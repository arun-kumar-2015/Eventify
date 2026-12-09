const Organization = require('../models/Organization');
const User = require('../models/User');
const Admin = require('../models/Admin');
const AppError = require('../utils/AppError');
const { signToken } = require('../middleware/authMiddleware');
const { uploadImage } = require('../services/uploadService');

const registerOrganization = async (req, res, next) => {
  try {
    const {
      organizationName,
      email,
      phone,
      password,
      description,
      logoUrl: bodyLogoUrl,
    } = req.body;

    if (!organizationName || !email || !phone || !password || !description) {
      return next(
        new AppError(
          'Organization name, email, phone, password, and description are required.',
          400
        )
      );
    }

    if (password.length < 8) {
      return next(new AppError('Password must be at least 8 characters long.', 400));
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    const existingOrg = await Organization.findOne({ email: normalizedEmail });

    if (existingUser || existingOrg) {
      return next(new AppError('An organization with this email already exists.', 409));
    }

    let logoUrl = bodyLogoUrl || '';
    if (req.file) {
      const uploaded = await uploadImage(req.file, 'eventify/organizations');
      logoUrl = uploaded.url;
    }

    const organization = await Organization.create({
      name: organizationName.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      logoUrl,
      description: description.trim(),
    });

    let user;
    try {
      user = await User.create({
        name: organizationName.trim(),
        email: normalizedEmail,
        password,
        role: 'organization',
        organizationId: organization._id,
        lastLoginAt: new Date(),
      });
      organization.ownerUserId = user._id;
      await organization.save();
    } catch (err) {
      await Organization.findByIdAndDelete(organization._id);
      throw err;
    }

    const token = signToken({
      id: user._id,
      role: 'organization',
      organizationId: organization._id,
    });

    res.status(201).json({
      success: true,
      message: 'Organization registered successfully.',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        organizationId: organization._id,
      },
      organization,
    });
  } catch (error) {
    next(error);
  }
};

const loginOrganization = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return next(new AppError('Email and password are required.', 400));
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      return next(new AppError('Invalid email or password.', 401));
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return next(new AppError('Invalid email or password.', 401));
    }

    if (!user.isActive) {
      return next(new AppError('Your user account is deactivated.', 403));
    }

    const organization = await Organization.findById(user.organizationId);
    if (!organization) {
      return next(new AppError('Associated organization not found.', 404));
    }

    if (!organization.isActive) {
      return next(
        new AppError(
          'Your organization account has been deactivated by an administrator.',
          403
        )
      );
    }

    user.lastLoginAt = new Date();
    await user.save({ validateBeforeSave: false });

    const token = signToken({
      id: user._id,
      role: 'organization',
      organizationId: organization._id,
    });

    res.json({
      success: true,
      message: 'Login successful.',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        organizationId: organization._id,
      },
      organization,
    });
  } catch (error) {
    next(error);
  }
};

const loginAdmin = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return next(new AppError('Email and password are required.', 400));
    }

    const normalizedEmail = email.trim().toLowerCase();
    const admin = await Admin.findOne({ email: normalizedEmail }).select('+password');
    if (!admin) {
      return next(new AppError('Invalid administrator credentials.', 401));
    }

    const isMatch = await admin.comparePassword(password);
    if (!isMatch) {
      return next(new AppError('Invalid administrator credentials.', 401));
    }

    if (!admin.isActive) {
      return next(new AppError('Administrator account is deactivated.', 403));
    }

    admin.lastLoginAt = new Date();
    await admin.save({ validateBeforeSave: false });

    const token = signToken({
      id: admin._id,
      role: 'admin',
    });

    res.json({
      success: true,
      message: 'Administrator login successful.',
      token,
      user: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: 'admin',
      },
    });
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res) => {
  res.json({
    success: true,
    user: req.user,
    organization: req.organization || null,
  });
};

const logout = async (req, res) => {
  res.json({
    success: true,
    message: 'Logged out successfully.',
  });
};

module.exports = {
  registerOrganization,
  loginOrganization,
  loginAdmin,
  getMe,
  logout,
};
