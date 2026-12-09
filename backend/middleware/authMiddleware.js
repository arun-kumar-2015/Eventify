const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Organization = require('../models/Organization');
const Admin = require('../models/Admin');
const Event = require('../models/Event');
const AppError = require('../utils/AppError');

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not configured.');
  }
  return secret;
};

const signToken = (payload) => {
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new AppError('Authentication required. Please log in.', 401));
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, getJwtSecret());

    if (decoded.role === 'admin') {
      const admin = await Admin.findById(decoded.id);
      if (!admin || !admin.isActive) {
        return next(new AppError('Admin account not found or deactivated.', 401));
      }
      req.user = {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: 'admin',
      };
      return next();
    }

    if (decoded.role === 'organization') {
      const user = await User.findById(decoded.id);
      if (!user) {
        return next(new AppError('User account not found.', 401));
      }
      if (!user.isActive) {
        return next(
          new AppError(
            'Your organization account has been deactivated by the platform administrator.',
            403
          )
        );
      }

      const organization = await Organization.findById(user.organizationId);
      if (!organization) {
        return next(new AppError('Associated organization not found.', 401));
      }
      if (!organization.isActive) {
        return next(
          new AppError(
            'Your organization account has been deactivated by the platform administrator.',
            403
          )
        );
      }

      req.user = {
        id: user._id,
        name: user.name,
        email: user.email,
        role: 'organization',
        organizationId: organization._id,
      };
      req.organization = organization;
      return next();
    }

    return next(new AppError('Invalid user role in token.', 401));
  } catch (error) {
    next(error);
  }
};

const requireOrganization = (req, res, next) => {
  if (!req.user || req.user.role !== 'organization' || !req.user.organizationId) {
    return next(new AppError('Access restricted to organization accounts.', 403));
  }
  next();
};

const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return next(new AppError('Access restricted to platform administrators.', 403));
  }
  next();
};

const verifyEventOwnership = async (req, res, next) => {
  try {
    const eventId = req.params.eventId || req.params.id;
    const event = await Event.findById(eventId);
    if (!event) {
      return next(new AppError('Event not found.', 404));
    }

    if (event.organizationId.toString() !== req.user.organizationId.toString()) {
      return next(
        new AppError('Forbidden: You do not have permission to access this event.', 403)
      );
    }

    req.event = event;
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  signToken,
  protect,
  requireOrganization,
  requireAdmin,
  verifyEventOwnership,
};
