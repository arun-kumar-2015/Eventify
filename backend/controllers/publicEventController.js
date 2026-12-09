const crypto = require('crypto');
const Event = require('../models/Event');
const Organization = require('../models/Organization');
const LandingPage = require('../models/LandingPage');
const RegistrationForm = require('../models/RegistrationForm');
const TicketCategory = require('../models/TicketCategory');
const Registration = require('../models/Registration');
const AppError = require('../utils/AppError');
const { validateDynamicSubmission } = require('../utils/validators');
const { buildQrPayload, generateQrDataUrl } = require('../services/qrService');
const { sendRegistrationConfirmationEmail } = require('../services/emailService');

const evaluateRegistrationState = (event, ticketCategories) => {
  const now = new Date();
  if (event.status !== 'published') {
    return {
      isOpen: false,
      closedReason:
        event.status === 'closed'
          ? 'Registrations for this event have been closed by the organizer.'
          : 'Registrations are currently unavailable.',
    };
  }

  if (event.registrationStartDate && now < new Date(event.registrationStartDate)) {
    return {
      isOpen: false,
      closedReason: `Registrations open on ${new Date(event.registrationStartDate).toLocaleString()}.`,
    };
  }

  if (event.registrationEndDate && now > new Date(event.registrationEndDate)) {
    return {
      isOpen: false,
      closedReason: 'The registration deadline for this event has passed.',
    };
  }

  if (
    event.maxRegistrationLimit !== null &&
    event.maxRegistrationLimit !== undefined &&
    event.registrationCount >= event.maxRegistrationLimit
  ) {
    return {
      isOpen: false,
      closedReason: 'This event has reached its maximum registration capacity.',
    };
  }

  const activeTickets = ticketCategories.filter((t) => t.isActive);
  const totalRemaining = activeTickets.reduce(
    (sum, t) => sum + Math.max(0, t.totalQuantity - t.registeredCount),
    0
  );

  if (activeTickets.length === 0 || totalRemaining <= 0) {
    return {
      isOpen: false,
      closedReason: 'All ticket categories are currently sold out.',
    };
  }

  return { isOpen: true, closedReason: '' };
};

const getPublicEvents = async (req, res, next) => {
  try {
    const activeOrgs = await Organization.find({ isActive: true }).select('_id name logoUrl').lean();
    const activeOrgIds = activeOrgs.map((o) => o._id);

    const events = await Event.find({
      status: 'published',
      organizationId: { $in: activeOrgIds },
    })
      .sort({ eventDate: 1 })
      .populate('organizationId', 'name logoUrl')
      .lean();

    res.json({
      success: true,
      events,
    });
  } catch (error) {
    next(error);
  }
};

const getPublicEventBySlug = async (req, res, next) => {
  try {
    const slug = req.params.slug.toLowerCase().trim();
    const event = await Event.findOne({
      slug,
      status: { $in: ['published', 'closed'] },
    }).lean();

    if (!event) {
      return next(new AppError('Event not found or is not currently published.', 404));
    }

    const organization = await Organization.findById(event.organizationId)
      .select('name email phone logoUrl description isActive')
      .lean();

    if (!organization || !organization.isActive) {
      return next(new AppError('This event is currently unavailable.', 404));
    }

    const [landingPage, registrationForm, ticketCategories] = await Promise.all([
      LandingPage.findOne({ eventId: event._id }).lean(),
      RegistrationForm.findOne({ eventId: event._id }).lean(),
      TicketCategory.find({ eventId: event._id, isActive: true })
        .sort({ sortOrder: 1, createdAt: 1 })
        .lean(),
    ]);

    const enrichedTickets = ticketCategories.map((t) => {
      let remainingSeats = Math.max(0, t.totalQuantity - t.registeredCount);
      if (event.maxRegistrationLimit !== null && event.maxRegistrationLimit !== undefined) {
        const eventRemaining = Math.max(0, event.maxRegistrationLimit - event.registrationCount);
        remainingSeats = Math.min(remainingSeats, eventRemaining);
      }
      return {
        ...t,
        remainingSeats,
      };
    });

    const registrationState = evaluateRegistrationState(event, ticketCategories);

    res.json({
      success: true,
      event,
      organization,
      landingPage,
      registrationForm,
      ticketCategories: enrichedTickets,
      registrationState,
    });
  } catch (error) {
    next(error);
  }
};

const registerParticipant = async (req, res, next) => {
  let incrementedEvent = false;
  let incrementedTicketId = null;

  try {
    const slug = req.params.slug.toLowerCase().trim();
    const { ticketCategoryId, responses } = req.body;

    if (!ticketCategoryId) {
      return next(new AppError('Please select a ticket category.', 400));
    }

    const event = await Event.findOne({ slug });
    if (!event || event.status !== 'published') {
      return next(
        new AppError('This event is not open for registration.', 400)
      );
    }

    const organization = await Organization.findById(event.organizationId).lean();
    if (!organization || !organization.isActive) {
      return next(new AppError('This event is currently unavailable.', 400));
    }

    const allTickets = await TicketCategory.find({ eventId: event._id, isActive: true });
    const regState = evaluateRegistrationState(event, allTickets);
    if (!regState.isOpen) {
      return next(new AppError(regState.closedReason, 400));
    }

    const registrationForm = await RegistrationForm.findOne({ eventId: event._id });
    if (!registrationForm) {
      return next(new AppError('Registration form is not configured for this event.', 500));
    }

    const validation = validateDynamicSubmission(registrationForm.fields, responses || {});
    if (!validation.valid) {
      return next(
        new AppError(
          Object.values(validation.errors)[0] || 'Please check your registration details.',
          400,
          validation.errors
        )
      );
    }

    // Prevent duplicate active registration by email for the same event
    const duplicate = await Registration.findOne({
      eventId: event._id,
      participantEmail: validation.participantEmail,
      status: 'confirmed',
    }).lean();

    if (duplicate) {
      return next(
        new AppError(
          `This email (${validation.participantEmail}) is already registered for ${event.title}.`,
          409
        )
      );
    }

    // Atomic check & increment on Event maxRegistrationLimit
    const eventLimitFilter = {
      _id: event._id,
      status: 'published',
      $or: [
        { maxRegistrationLimit: null },
        { maxRegistrationLimit: { $exists: false } },
        { $expr: { $lt: ['$registrationCount', '$maxRegistrationLimit'] } },
      ],
    };

    const reservedEvent = await Event.findOneAndUpdate(
      eventLimitFilter,
      { $inc: { registrationCount: 1 } },
      { new: true }
    );

    if (!reservedEvent) {
      return next(new AppError('Event registration capacity has been reached.', 409));
    }
    incrementedEvent = true;

    // Atomic check & increment on TicketCategory capacity
    const reservedTicket = await TicketCategory.findOneAndUpdate(
      {
        _id: ticketCategoryId,
        eventId: event._id,
        isActive: true,
        $expr: { $lt: ['$registeredCount', '$totalQuantity'] },
      },
      { $inc: { registeredCount: 1 } },
      { new: true }
    );

    if (!reservedTicket) {
      await Event.updateOne({ _id: event._id }, { $inc: { registrationCount: -1 } });
      incrementedEvent = false;
      return next(
        new AppError('Selected ticket category is sold out or unavailable.', 409)
      );
    }
    incrementedTicketId = reservedTicket._id;

    const year = new Date().getFullYear();
    const registrationId = `EVT-${year}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const qrPayload = buildQrPayload({
      registrationId,
      eventId: event._id,
      eventSlug: event.slug,
      participantName: validation.participantName,
      ticketCategoryName: reservedTicket.name,
    });

    const qrCodeDataUrl = await generateQrDataUrl(qrPayload);

    const registration = await Registration.create({
      registrationId,
      eventId: event._id,
      organizationId: event.organizationId,
      ticketCategoryId: reservedTicket._id,
      ticketCategoryName: reservedTicket.name,
      participantName: validation.participantName,
      participantEmail: validation.participantEmail,
      participantPhone: validation.participantPhone,
      responses: validation.sanitizedResponses,
      submittedFields: validation.submittedFields,
      qrToken: qrPayload,
      status: 'confirmed',
      emailSent: false,
    });

    // Send confirmation email
    const emailResult = await sendRegistrationConfirmationEmail({
      to: registration.participantEmail,
      participantName: registration.participantName,
      event,
      registrationId: registration.registrationId,
      ticketCategoryName: reservedTicket.name,
      qrCodeDataUrl,
    });

    if (emailResult.sent) {
      registration.emailSent = true;
      await registration.save();
    }

    res.status(201).json({
      success: true,
      message: 'Registration confirmed successfully!',
      registration: {
        registrationId: registration.registrationId,
        participantName: registration.participantName,
        participantEmail: registration.participantEmail,
        participantPhone: registration.participantPhone,
        ticketCategoryName: registration.ticketCategoryName,
        registeredAt: registration.registeredAt,
        emailSent: registration.emailSent,
        qrCodeDataUrl,
        qrToken: registration.qrToken,
      },
      event: {
        title: event.title,
        slug: event.slug,
        eventDate: event.eventDate,
        startTime: event.startTime,
        endTime: event.endTime,
        mode: event.mode,
        venue: event.venue,
        organizerName: event.organizerName,
        contactEmail: event.contactEmail,
      },
    });
  } catch (error) {
    // Rollback atomic counters if registration creation failed
    if (incrementedTicketId) {
      await TicketCategory.updateOne(
        { _id: incrementedTicketId },
        { $inc: { registeredCount: -1 } }
      );
    }
    if (incrementedEvent) {
      const ev = await Event.findOne({ slug: req.params.slug.toLowerCase().trim() }).select('_id');
      if (ev) {
        await Event.updateOne({ _id: ev._id }, { $inc: { registrationCount: -1 } });
      }
    }
    next(error);
  }
};

const getRegistrationConfirmation = async (req, res, next) => {
  try {
    const { registrationId } = req.params;
    const registration = await Registration.findOne({ registrationId }).lean();
    if (!registration) {
      return next(new AppError('Registration ticket not found.', 404));
    }

    const event = await Event.findById(registration.eventId)
      .select('title slug eventDate startTime endTime mode venue organizerName contactEmail')
      .lean();

    const qrCodeDataUrl = await generateQrDataUrl(registration.qrToken);

    res.json({
      success: true,
      registration: {
        registrationId: registration.registrationId,
        participantName: registration.participantName,
        participantEmail: registration.participantEmail,
        participantPhone: registration.participantPhone,
        ticketCategoryName: registration.ticketCategoryName,
        registeredAt: registration.registeredAt,
        status: registration.status,
        qrCodeDataUrl,
        qrToken: registration.qrToken,
      },
      event,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPublicEvents,
  getPublicEventBySlug,
  registerParticipant,
  getRegistrationConfirmation,
};
