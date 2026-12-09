const TicketCategory = require('../models/TicketCategory');
const AppError = require('../utils/AppError');

const getTicketCategories = async (req, res, next) => {
  try {
    const categories = await TicketCategory.find({ eventId: req.event._id }).sort({
      sortOrder: 1,
      createdAt: 1,
    });

    res.json({
      success: true,
      ticketCategories: categories,
      eventSettings: {
        maxRegistrationLimit: req.event.maxRegistrationLimit,
        registrationStartDate: req.event.registrationStartDate,
        registrationEndDate: req.event.registrationEndDate,
        registrationCount: req.event.registrationCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

const createTicketCategory = async (req, res, next) => {
  try {
    const { name, description, totalQuantity, isActive, sortOrder } = req.body;

    if (!name || !String(name).trim()) {
      return next(new AppError('Ticket category name is required.', 400));
    }

    const qty = Number(totalQuantity);
    if (!Number.isInteger(qty) || qty < 1) {
      return next(new AppError('Total quantity must be a whole number of at least 1.', 400));
    }

    const count = await TicketCategory.countDocuments({ eventId: req.event._id });
    const category = await TicketCategory.create({
      eventId: req.event._id,
      organizationId: req.user.organizationId,
      name: String(name).trim(),
      description: description ? String(description).trim() : '',
      totalQuantity: qty,
      price: 0, // Always FREE
      isActive: isActive !== undefined ? Boolean(isActive) : true,
      sortOrder: sortOrder !== undefined ? Number(sortOrder) : count,
    });

    res.status(201).json({
      success: true,
      message: 'Ticket category created successfully.',
      ticketCategory: category,
    });
  } catch (error) {
    next(error);
  }
};

const updateTicketCategory = async (req, res, next) => {
  try {
    const { ticketId } = req.params;
    const category = await TicketCategory.findOne({
      _id: ticketId,
      eventId: req.event._id,
      organizationId: req.user.organizationId,
    });

    if (!category) {
      return next(new AppError('Ticket category not found.', 404));
    }

    const { name, description, totalQuantity, isActive, sortOrder } = req.body;

    if (name !== undefined) {
      if (!String(name).trim()) {
        return next(new AppError('Ticket category name cannot be empty.', 400));
      }
      category.name = String(name).trim();
    }

    if (description !== undefined) {
      category.description = String(description).trim();
    }

    if (totalQuantity !== undefined) {
      const qty = Number(totalQuantity);
      if (!Number.isInteger(qty) || qty < 1) {
        return next(new AppError('Total quantity must be a whole number of at least 1.', 400));
      }
      if (qty < category.registeredCount) {
        return next(
          new AppError(
            `Total quantity cannot be less than already booked seats (${category.registeredCount}).`,
            400
          )
        );
      }
      category.totalQuantity = qty;
    }

    if (isActive !== undefined) {
      category.isActive = Boolean(isActive);
    }

    if (sortOrder !== undefined) {
      category.sortOrder = Number(sortOrder);
    }

    category.price = 0; // Always FREE
    await category.save();

    res.json({
      success: true,
      message: 'Ticket category updated successfully.',
      ticketCategory: category,
    });
  } catch (error) {
    next(error);
  }
};

const deleteTicketCategory = async (req, res, next) => {
  try {
    const { ticketId } = req.params;
    const category = await TicketCategory.findOne({
      _id: ticketId,
      eventId: req.event._id,
      organizationId: req.user.organizationId,
    });

    if (!category) {
      return next(new AppError('Ticket category not found.', 404));
    }

    if (category.registeredCount > 0) {
      return next(
        new AppError(
          'Cannot delete a ticket category that already has confirmed registrations. You can disable it instead.',
          400
        )
      );
    }

    await TicketCategory.findByIdAndDelete(category._id);

    res.json({
      success: true,
      message: 'Ticket category deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

const updateTicketSettings = async (req, res, next) => {
  try {
    const event = req.event;
    const { maxRegistrationLimit, registrationStartDate, registrationEndDate } = req.body;

    if (maxRegistrationLimit === '' || maxRegistrationLimit === null || maxRegistrationLimit === undefined) {
      event.maxRegistrationLimit = null;
    } else {
      const limit = Number(maxRegistrationLimit);
      if (!Number.isInteger(limit) || limit < 1) {
        return next(new AppError('Maximum registration limit must be at least 1.', 400));
      }
      if (limit < event.registrationCount) {
        return next(
          new AppError(
            `Maximum limit cannot be lower than current registrations (${event.registrationCount}).`,
            400
          )
        );
      }
      event.maxRegistrationLimit = limit;
    }

    event.registrationStartDate = registrationStartDate ? new Date(registrationStartDate) : null;
    event.registrationEndDate = registrationEndDate ? new Date(registrationEndDate) : null;

    if (
      event.registrationStartDate &&
      event.registrationEndDate &&
      event.registrationStartDate > event.registrationEndDate
    ) {
      return next(
        new AppError('Registration start date cannot be after the registration end date.', 400)
      );
    }

    await event.save();

    res.json({
      success: true,
      message: 'Registration settings updated successfully.',
      event,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTicketCategories,
  createTicketCategory,
  updateTicketCategory,
  deleteTicketCategory,
  updateTicketSettings,
};
