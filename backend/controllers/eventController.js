const crypto = require('crypto');
const slugify = require('slugify');
const Event = require('../models/Event');
const LandingPage = require('../models/LandingPage');
const RegistrationForm = require('../models/RegistrationForm');
const TicketCategory = require('../models/TicketCategory');
const Registration = require('../models/Registration');
const AppError = require('../utils/AppError');
const { uploadImage } = require('../services/uploadService');
const {
  createDefaultLandingPageData,
  createDefaultRegistrationFormFields,
} = require('../utils/defaultTemplates');

const generateUniqueSlug = async (title, customSlug = null, excludeEventId = null) => {
  const baseSource = customSlug || title || 'event';
  let baseSlug = slugify(baseSource, { lower: true, strict: true, trim: true });
  if (!baseSlug) baseSlug = `event-${crypto.randomBytes(3).toString('hex')}`;

  let candidate = baseSlug;
  let counter = 1;
  while (true) {
    const query = { slug: candidate };
    if (excludeEventId) query._id = { $ne: excludeEventId };
    const existing = await Event.findOne(query).select('_id').lean();
    if (!existing) return candidate;
    candidate = `${baseSlug}-${counter}`;
    counter += 1;
  }
};

const createEvent = async (req, res, next) => {
  try {
    const {
      title,
      description,
      category,
      eventDate,
      startTime,
      endTime,
      mode,
      venue,
      onlineLink,
      organizerName,
      contactEmail,
      contactPhone,
      bannerUrl: bodyBannerUrl,
      logoUrl: bodyLogoUrl,
      slug: requestedSlug,
      maxRegistrationLimit,
      registrationStartDate,
      registrationEndDate,
    } = req.body;

    let bannerUrl = bodyBannerUrl || '';
    let logoUrl = bodyLogoUrl || '';

    if (req.files) {
      if (req.files.banner && req.files.banner[0]) {
        const uploaded = await uploadImage(req.files.banner[0], 'eventify/events/banners');
        bannerUrl = uploaded.url;
      }
      if (req.files.logo && req.files.logo[0]) {
        const uploaded = await uploadImage(req.files.logo[0], 'eventify/events/logos');
        logoUrl = uploaded.url;
      }
    }

    const slug = await generateUniqueSlug(title, requestedSlug);

    const event = await Event.create({
      organizationId: req.user.organizationId,
      title,
      slug,
      description,
      category,
      eventDate,
      startTime,
      endTime,
      mode: mode || 'offline',
      venue,
      onlineLink: onlineLink || '',
      organizerName,
      contactEmail,
      contactPhone,
      bannerUrl,
      logoUrl,
      status: 'draft',
      maxRegistrationLimit: maxRegistrationLimit ? Number(maxRegistrationLimit) : null,
      registrationStartDate: registrationStartDate || null,
      registrationEndDate: registrationEndDate || null,
    });

    // Initialize default Landing Page, Dynamic Registration Form, and starter Free Ticket Category
    const defaultLanding = createDefaultLandingPageData(event, req.organization);
    const [landingPage, registrationForm, defaultTicket] = await Promise.all([
      LandingPage.create({
        eventId: event._id,
        organizationId: req.user.organizationId,
        ...defaultLanding,
      }),
      RegistrationForm.create({
        eventId: event._id,
        organizationId: req.user.organizationId,
        fields: createDefaultRegistrationFormFields(),
      }),
      TicketCategory.create({
        eventId: event._id,
        organizationId: req.user.organizationId,
        name: 'General Pass',
        description: 'Standard free admission pass for all attendees.',
        totalQuantity: 100,
        price: 0,
        sortOrder: 0,
      }),
    ]);

    res.status(201).json({
      success: true,
      message: 'Event created successfully.',
      event,
      landingPage,
      registrationForm,
      ticketCategories: [defaultTicket],
    });
  } catch (error) {
    next(error);
  }
};

const getMyEvents = async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const query = { organizationId: req.user.organizationId };

    if (status && status !== 'all') {
      query.status = status;
    }
    if (search) {
      query.$or = [
        { title: { $regex: search.trim(), $options: 'i' } },
        { venue: { $regex: search.trim(), $options: 'i' } },
        { category: { $regex: search.trim(), $options: 'i' } },
      ];
    }

    const events = await Event.find(query).sort({ createdAt: -1 }).lean();

    // Fetch ticket totals per event
    const eventIds = events.map((e) => e._id);
    const tickets = await TicketCategory.find({ eventId: { $in: eventIds } }).lean();
    const ticketMap = {};
    for (const t of tickets) {
      const key = String(t.eventId);
      if (!ticketMap[key]) ticketMap[key] = { totalCapacity: 0, totalBooked: 0, categoryCount: 0 };
      if (t.isActive) {
        ticketMap[key].totalCapacity += t.totalQuantity;
      }
      ticketMap[key].totalBooked += t.registeredCount;
      ticketMap[key].categoryCount += 1;
    }

    const enriched = events.map((ev) => ({
      ...ev,
      ticketSummary: ticketMap[String(ev._id)] || {
        totalCapacity: 0,
        totalBooked: 0,
        categoryCount: 0,
      },
    }));

    res.json({
      success: true,
      events: enriched,
    });
  } catch (error) {
    next(error);
  }
};

const getEventById = async (req, res, next) => {
  try {
    const event = req.event;
    const [landingPage, registrationForm, ticketCategories] = await Promise.all([
      LandingPage.findOne({ eventId: event._id }),
      RegistrationForm.findOne({ eventId: event._id }),
      TicketCategory.find({ eventId: event._id }).sort({ sortOrder: 1, createdAt: 1 }),
    ]);

    res.json({
      success: true,
      event,
      landingPage,
      registrationForm,
      ticketCategories,
    });
  } catch (error) {
    next(error);
  }
};

const updateEvent = async (req, res, next) => {
  try {
    const event = req.event;
    const updatableFields = [
      'title',
      'description',
      'category',
      'eventDate',
      'startTime',
      'endTime',
      'mode',
      'venue',
      'onlineLink',
      'organizerName',
      'contactEmail',
      'contactPhone',
      'bannerUrl',
      'logoUrl',
      'registrationStartDate',
      'registrationEndDate',
    ];

    updatableFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        event[field] = req.body[field] === '' && field.endsWith('Date') ? null : req.body[field];
      }
    });

    if (req.body.maxRegistrationLimit !== undefined) {
      const limit = req.body.maxRegistrationLimit;
      if (limit === '' || limit === null) {
        event.maxRegistrationLimit = null;
      } else {
        const numericLimit = Number(limit);
        if (Number.isNaN(numericLimit) || numericLimit < event.registrationCount) {
          return next(
            new AppError(
              `Maximum registration limit cannot be less than current registrations (${event.registrationCount}).`,
              400
            )
          );
        }
        event.maxRegistrationLimit = numericLimit;
      }
    }

    if (req.body.slug && req.body.slug !== event.slug) {
      event.slug = await generateUniqueSlug(event.title, req.body.slug, event._id);
    }

    if (req.files) {
      if (req.files.banner && req.files.banner[0]) {
        const uploaded = await uploadImage(req.files.banner[0], 'eventify/events/banners');
        event.bannerUrl = uploaded.url;
      }
      if (req.files.logo && req.files.logo[0]) {
        const uploaded = await uploadImage(req.files.logo[0], 'eventify/events/logos');
        event.logoUrl = uploaded.url;
      }
    }

    await event.save();

    res.json({
      success: true,
      message: 'Event updated successfully.',
      event,
    });
  } catch (error) {
    next(error);
  }
};

const updateEventStatus = async (req, res, next) => {
  try {
    const event = req.event;
    const { status } = req.body;
    const allowedStatuses = ['draft', 'published', 'closed', 'cancelled'];

    if (!allowedStatuses.includes(status)) {
      return next(
        new AppError(
          `Invalid status. Allowed values: ${allowedStatuses.join(', ')}`,
          400
        )
      );
    }

    if (event.status === 'taken_down') {
      return next(
        new AppError(
          'This event was taken down by an administrator and cannot be republished.',
          403
        )
      );
    }

    if (status === 'published') {
      const activeTickets = await TicketCategory.countDocuments({
        eventId: event._id,
        isActive: true,
      });
      if (activeTickets === 0) {
        return next(
          new AppError(
            'Please create at least one active ticket category before publishing the event.',
            400
          )
        );
      }
    }

    event.status = status;
    await event.save();

    res.json({
      success: true,
      message: `Event status updated to ${status}.`,
      event,
    });
  } catch (error) {
    next(error);
  }
};

const deleteEvent = async (req, res, next) => {
  try {
    const event = req.event;
    await Promise.all([
      LandingPage.deleteMany({ eventId: event._id }),
      RegistrationForm.deleteMany({ eventId: event._id }),
      TicketCategory.deleteMany({ eventId: event._id }),
      Registration.deleteMany({ eventId: event._id }),
      Event.findByIdAndDelete(event._id),
    ]);

    res.json({
      success: true,
      message: 'Event and all related records deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createEvent,
  getMyEvents,
  getEventById,
  updateEvent,
  updateEventStatus,
  deleteEvent,
};
