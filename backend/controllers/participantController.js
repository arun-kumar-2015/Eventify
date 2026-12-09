const Registration = require('../models/Registration');
const TicketCategory = require('../models/TicketCategory');
const RegistrationForm = require('../models/RegistrationForm');
const Event = require('../models/Event');
const AppError = require('../utils/AppError');
const { generateQrDataUrl } = require('../services/qrService');

const escapeCsvCell = (value) => {
  if (value === undefined || value === null) return '';
  const str = Array.isArray(value) ? value.join('; ') : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const buildParticipantFilter = (baseQuery, queryParams) => {
  const filter = { ...baseQuery };
  const { search, ticketCategoryId, startDate, endDate, eventId } = queryParams;

  if (eventId && eventId !== 'all') {
    filter.eventId = eventId;
  }

  if (ticketCategoryId && ticketCategoryId !== 'all') {
    filter.ticketCategoryId = ticketCategoryId;
  }

  if (startDate || endDate) {
    filter.registeredAt = {};
    if (startDate) {
      filter.registeredAt.$gte = new Date(startDate);
    }
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      filter.registeredAt.$lte = end;
    }
  }

  if (search && search.trim()) {
    const regex = { $regex: search.trim(), $options: 'i' };
    filter.$or = [
      { registrationId: regex },
      { participantName: regex },
      { participantEmail: regex },
      { participantPhone: regex },
    ];
  }

  return filter;
};

const getEventParticipants = async (req, res, next) => {
  try {
    const event = req.event;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const filter = buildParticipantFilter(
      { eventId: event._id, organizationId: req.user.organizationId },
      req.query
    );

    const [participants, totalFiltered, ticketCategories, dailyAgg] = await Promise.all([
      Registration.find(filter)
        .sort({ registeredAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Registration.countDocuments(filter),
      TicketCategory.find({ eventId: event._id }).sort({ sortOrder: 1 }).lean(),
      Registration.aggregate([
        { $match: { eventId: event._id, status: 'confirmed' } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$registeredAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const categoryBreakdown = ticketCategories.map((t) => ({
      _id: t._id,
      name: t.name,
      totalQuantity: t.totalQuantity,
      registeredCount: t.registeredCount,
      remainingSeats: Math.max(0, t.totalQuantity - t.registeredCount),
      isActive: t.isActive,
    }));

    const totalCategoryCapacity = ticketCategories
      .filter((t) => t.isActive)
      .reduce((sum, t) => sum + t.totalQuantity, 0);

    const totalRemainingFromCategories = ticketCategories
      .filter((t) => t.isActive)
      .reduce((sum, t) => sum + Math.max(0, t.totalQuantity - t.registeredCount), 0);

    const remainingSeats =
      event.maxRegistrationLimit !== null && event.maxRegistrationLimit !== undefined
        ? Math.min(
            totalRemainingFromCategories,
            Math.max(0, event.maxRegistrationLimit - event.registrationCount)
          )
        : totalRemainingFromCategories;

    res.json({
      success: true,
      participants,
      pagination: {
        page,
        limit,
        total: totalFiltered,
        pages: Math.ceil(totalFiltered / limit) || 1,
      },
      stats: {
        totalRegistrations: event.registrationCount,
        totalCapacity:
          event.maxRegistrationLimit !== null && event.maxRegistrationLimit !== undefined
            ? Math.min(totalCategoryCapacity, event.maxRegistrationLimit)
            : totalCategoryCapacity,
        remainingSeats,
        categoryBreakdown,
        registrationsOverTime: dailyAgg.map((d) => ({ date: d._id, registrations: d.count })),
      },
    });
  } catch (error) {
    next(error);
  }
};

const getOrganizationParticipants = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
    const skip = (page - 1) * limit;

    const filter = buildParticipantFilter(
      { organizationId: req.user.organizationId },
      req.query
    );

    const [participants, total, events, ticketCategories] = await Promise.all([
      Registration.find(filter)
        .sort({ registeredAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('eventId', 'title slug eventDate')
        .lean(),
      Registration.countDocuments(filter),
      Event.find({ organizationId: req.user.organizationId })
        .select('title slug eventDate')
        .sort({ createdAt: -1 })
        .lean(),
      TicketCategory.find({ organizationId: req.user.organizationId })
        .select('name eventId')
        .lean(),
    ]);

    res.json({
      success: true,
      participants,
      events,
      ticketCategories,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getParticipantById = async (req, res, next) => {
  try {
    const registration = await Registration.findById(req.params.id)
      .populate('eventId', 'title slug eventDate startTime endTime venue mode')
      .lean();

    if (!registration) {
      return next(new AppError('Participant registration not found.', 404));
    }

    if (registration.organizationId.toString() !== req.user.organizationId.toString()) {
      return next(
        new AppError('Forbidden: You do not have permission to view this participant.', 403)
      );
    }

    const qrCodeDataUrl = await generateQrDataUrl(registration.qrToken);

    res.json({
      success: true,
      participant: {
        ...registration,
        qrCodeDataUrl,
      },
    });
  } catch (error) {
    next(error);
  }
};

const exportEventParticipantsCsv = async (req, res, next) => {
  try {
    const event = req.event;
    const filter = buildParticipantFilter(
      { eventId: event._id, organizationId: req.user.organizationId },
      req.query
    );

    const [registrations, form] = await Promise.all([
      Registration.find(filter).sort({ registeredAt: -1 }).lean(),
      RegistrationForm.findOne({ eventId: event._id }).lean(),
    ]);

    const dynamicFields = form?.fields || [];
    const headers = [
      'Registration ID',
      'Participant Name',
      'Email',
      'Phone',
      'Ticket Category',
      'Status',
      'Registration Date',
      ...dynamicFields.map((f) => f.label),
    ];

    const rows = registrations.map((reg) => {
      const baseCols = [
        reg.registrationId,
        reg.participantName,
        reg.participantEmail,
        reg.participantPhone,
        reg.ticketCategoryName,
        reg.status,
        new Date(reg.registeredAt).toISOString(),
      ];

      const dynamicCols = dynamicFields.map((f) => {
        const val = reg.responses?.[f.name] ?? '';
        return val;
      });

      return [...baseCols, ...dynamicCols].map(escapeCsvCell).join(',');
    });

    const csvContent = '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${event.slug}-participants.csv"`
    );
    res.send(csvContent);
  } catch (error) {
    next(error);
  }
};

const exportOrganizationParticipantsCsv = async (req, res, next) => {
  try {
    const filter = buildParticipantFilter(
      { organizationId: req.user.organizationId },
      req.query
    );

    const registrations = await Registration.find(filter)
      .sort({ registeredAt: -1 })
      .populate('eventId', 'title slug')
      .lean();

    const headers = [
      'Registration ID',
      'Event Name',
      'Participant Name',
      'Email',
      'Phone',
      'Ticket Category',
      'Status',
      'Registration Date',
      'Submitted Responses (JSON)',
    ];

    const rows = registrations.map((reg) =>
      [
        reg.registrationId,
        reg.eventId?.title || '',
        reg.participantName,
        reg.participantEmail,
        reg.participantPhone,
        reg.ticketCategoryName,
        reg.status,
        new Date(reg.registeredAt).toISOString(),
        JSON.stringify(reg.responses || {}),
      ]
        .map(escapeCsvCell)
        .join(',')
    );

    const csvContent = '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="eventify-participants.csv"');
    res.send(csvContent);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getEventParticipants,
  getOrganizationParticipants,
  getParticipantById,
  exportEventParticipantsCsv,
  exportOrganizationParticipantsCsv,
};
