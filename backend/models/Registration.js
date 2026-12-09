const mongoose = require('mongoose');

const submittedFieldSchema = new mongoose.Schema(
  {
    fieldId: { type: String, required: true },
    name: { type: String, required: true },
    label: { type: String, required: true },
    type: { type: String, required: true },
    value: { type: mongoose.Schema.Types.Mixed, default: '' },
  },
  { _id: false }
);

const registrationSchema = new mongoose.Schema(
  {
    registrationId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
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
    ticketCategoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TicketCategory',
      required: true,
      index: true,
    },
    ticketCategoryName: {
      type: String,
      required: true,
      trim: true,
    },
    participantName: {
      type: String,
      required: true,
      trim: true,
    },
    participantEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    participantPhone: {
      type: String,
      default: '',
      trim: true,
    },
    responses: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    submittedFields: {
      type: [submittedFieldSchema],
      default: [],
    },
    qrToken: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['confirmed', 'cancelled'],
      default: 'confirmed',
      index: true,
    },
    emailSent: {
      type: Boolean,
      default: false,
    },
    registeredAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate confirmed registrations for the same email on the same event
registrationSchema.index(
  { eventId: 1, participantEmail: 1 },
  { unique: true, partialFilterExpression: { status: 'confirmed' } }
);
registrationSchema.index({ organizationId: 1, registeredAt: -1 });
registrationSchema.index({ eventId: 1, ticketCategoryId: 1 });

module.exports = mongoose.model('Registration', registrationSchema);
