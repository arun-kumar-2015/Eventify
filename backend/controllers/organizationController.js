const Organization = require('../models/Organization');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const AppError = require('../utils/AppError');
const { uploadImage } = require('../services/uploadService');

const getDashboardOverview = async (req, res, next) => {
  try {
    const orgId = req.user.organizationId;
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const [
      totalEvents,
      activeEvents,
      totalRegistrations,
      upcomingEvents,
      pastEvents,
      recentRegistrations,
    ] = await Promise.all([
      Event.countDocuments({ organizationId: orgId }),
      Event.countDocuments({ organizationId: orgId, status: 'published' }),
      Registration.countDocuments({ organizationId: orgId, status: 'confirmed' }),
      Event.find({
        organizationId: orgId,
        eventDate: { $gte: startOfToday },
        status: { $nin: ['cancelled'] },
      })
        .sort({ eventDate: 1 })
        .limit(6)
        .lean(),
      Event.find({
        organizationId: orgId,
        eventDate: { $lt: startOfToday },
      })
        .sort({ eventDate: -1 })
        .limit(6)
        .lean(),
      Registration.find({ organizationId: orgId, status: 'confirmed' })
        .sort({ registeredAt: -1 })
        .limit(8)
        .populate('eventId', 'title slug eventDate')
        .lean(),
    ]);

    res.json({
      success: true,
      stats: {
        totalEvents,
        activeEvents,
        totalRegistrations,
      },
      upcomingEvents,
      pastEvents,
      recentRegistrations,
    });
  } catch (error) {
    next(error);
  }
};

const getProfile = async (req, res) => {
  res.json({
    success: true,
    organization: req.organization,
  });
};

const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, description, logoUrl } = req.body;
    const organization = await Organization.findById(req.user.organizationId);
    if (!organization) {
      return next(new AppError('Organization not found.', 404));
    }

    if (name !== undefined) organization.name = name.trim();
    if (phone !== undefined) organization.phone = phone.trim();
    if (description !== undefined) organization.description = description.trim();
    if (logoUrl !== undefined) organization.logoUrl = logoUrl.trim();

    if (req.file) {
      const uploaded = await uploadImage(req.file, 'eventify/organizations');
      organization.logoUrl = uploaded.url;
    }

    await organization.save();

    res.json({
      success: true,
      message: 'Organization profile updated successfully.',
      organization,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardOverview,
  getProfile,
  updateProfile,
};
