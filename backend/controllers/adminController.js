const Organization = require('../models/Organization');
const User = require('../models/User');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const AppError = require('../utils/AppError');

const getAdminStats = async (req, res, next) => {
  try {
    const [
      totalOrganizations,
      activeOrganizations,
      totalEvents,
      publishedEvents,
      totalRegistrations,
      recentOrganizations,
      recentEvents,
    ] = await Promise.all([
      Organization.countDocuments(),
      Organization.countDocuments({ isActive: true }),
      Event.countDocuments(),
      Event.countDocuments({ status: 'published' }),
      Registration.countDocuments({ status: 'confirmed' }),
      Organization.find().sort({ createdAt: -1 }).limit(5).lean(),
      Event.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('organizationId', 'name email')
        .lean(),
    ]);

    res.json({
      success: true,
      stats: {
        totalOrganizations,
        activeOrganizations,
        totalEvents,
        publishedEvents,
        totalRegistrations,
      },
      recentOrganizations,
      recentEvents,
    });
  } catch (error) {
    next(error);
  }
};

const getAllOrganizations = async (req, res, next) => {
  try {
    const { search, status } = req.query;
    const query = {};
    if (status === 'active') query.isActive = true;
    if (status === 'inactive') query.isActive = false;
    if (search && search.trim()) {
      const regex = { $regex: search.trim(), $options: 'i' };
      query.$or = [{ name: regex }, { email: regex }];
    }

    const organizations = await Organization.find(query).sort({ createdAt: -1 }).lean();
    const orgIds = organizations.map((o) => o._id);

    const [eventCounts, regCounts] = await Promise.all([
      Event.aggregate([
        { $match: { organizationId: { $in: orgIds } } },
        { $group: { _id: '$organizationId', count: { $sum: 1 } } },
      ]),
      Registration.aggregate([
        { $match: { organizationId: { $in: orgIds }, status: 'confirmed' } },
        { $group: { _id: '$organizationId', count: { $sum: 1 } } },
      ]),
    ]);

    const eventMap = Object.fromEntries(eventCounts.map((e) => [String(e._id), e.count]));
    const regMap = Object.fromEntries(regCounts.map((r) => [String(r._id), r.count]));

    const enriched = organizations.map((org) => ({
      ...org,
      eventCount: eventMap[String(org._id)] || 0,
      registrationCount: regMap[String(org._id)] || 0,
    }));

    res.json({
      success: true,
      organizations: enriched,
    });
  } catch (error) {
    next(error);
  }
};

const getOrganizationDetails = async (req, res, next) => {
  try {
    const organization = await Organization.findById(req.params.id).lean();
    if (!organization) {
      return next(new AppError('Organization not found.', 404));
    }

    const [events, totalRegistrations] = await Promise.all([
      Event.find({ organizationId: organization._id }).sort({ createdAt: -1 }).lean(),
      Registration.countDocuments({ organizationId: organization._id, status: 'confirmed' }),
    ]);

    res.json({
      success: true,
      organization,
      events,
      totalRegistrations,
    });
  } catch (error) {
    next(error);
  }
};

const toggleOrganizationStatus = async (req, res, next) => {
  try {
    const { isActive } = req.body;
    if (typeof isActive !== 'boolean') {
      return next(new AppError('isActive must be a boolean.', 400));
    }

    const organization = await Organization.findByIdAndUpdate(
      req.params.id,
      { isActive },
      { new: true }
    );

    if (!organization) {
      return next(new AppError('Organization not found.', 404));
    }

    await User.updateMany({ organizationId: organization._id }, { isActive });

    res.json({
      success: true,
      message: `Organization ${isActive ? 'activated' : 'deactivated'} successfully.`,
      organization,
    });
  } catch (error) {
    next(error);
  }
};

const getAllEventsAdmin = async (req, res, next) => {
  try {
    const { search, status } = req.query;
    const query = {};
    if (status && status !== 'all') query.status = status;
    if (search && search.trim()) {
      const regex = { $regex: search.trim(), $options: 'i' };
      query.$or = [{ title: regex }, { slug: regex }, { venue: regex }];
    }

    const events = await Event.find(query)
      .sort({ createdAt: -1 })
      .populate('organizationId', 'name email isActive')
      .lean();

    res.json({
      success: true,
      events,
    });
  } catch (error) {
    next(error);
  }
};

const takedownOrRestoreEvent = async (req, res, next) => {
  try {
    const { action, reason } = req.body;
    const event = await Event.findById(req.params.id);
    if (!event) {
      return next(new AppError('Event not found.', 404));
    }

    if (action === 'takedown') {
      event.status = 'taken_down';
      event.takedownReason = reason || 'Taken down by platform administrator for policy review.';
    } else if (action === 'restore') {
      event.status = 'draft';
      event.takedownReason = '';
    } else {
      return next(new AppError('Invalid action. Use "takedown" or "restore".', 400));
    }

    await event.save();

    res.json({
      success: true,
      message:
        action === 'takedown'
          ? 'Event has been taken down from public access.'
          : 'Event restored to draft status.',
      event,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAdminStats,
  getAllOrganizations,
  getOrganizationDetails,
  toggleOrganizationStatus,
  getAllEventsAdmin,
  takedownOrRestoreEvent,
};
