const mongoose = require('mongoose');

const ticketCategorySchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Ticket category name is required'],
      trim: true,
      maxlength: [100, 'Category name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [400, 'Description cannot exceed 400 characters'],
    },
    totalQuantity: {
      type: Number,
      required: [true, 'Total quantity is required'],
      min: [1, 'Total quantity must be at least 1'],
    },
    registeredCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    price: {
      type: Number,
      default: 0,
      validate: {
        validator: (v) => v === 0,
        message: 'All tickets on Eventify are FREE (price must be 0)',
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

ticketCategorySchema.virtual('remainingSeats').get(function () {
  return Math.max(0, this.totalQuantity - this.registeredCount);
});

ticketCategorySchema.set('toJSON', { virtuals: true });
ticketCategorySchema.set('toObject', { virtuals: true });

ticketCategorySchema.index({ eventId: 1, sortOrder: 1 });

module.exports = mongoose.model('TicketCategory', ticketCategorySchema);
