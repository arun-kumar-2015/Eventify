const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Event name is required'],
      trim: true,
      maxlength: [150, 'Event name cannot exceed 150 characters'],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Event description is required'],
      trim: true,
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Event category is required'],
      trim: true,
      enum: [
        'Conference',
        'Workshop',
        'Hackathon',
        'Tech Fest',
        'Seminar',
        'Webinar',
        'Networking',
        'Cultural',
        'Sports',
        'Other',
      ],
    },
    eventDate: {
      type: Date,
      required: [true, 'Event date is required'],
      index: true,
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required'],
      trim: true,
    },
    endTime: {
      type: String,
      required: [true, 'End time is required'],
      trim: true,
    },
    mode: {
      type: String,
      enum: ['offline', 'online', 'hybrid'],
      required: [true, 'Event mode is required'],
      default: 'offline',
    },
    venue: {
      type: String,
      required: [true, 'Venue or location is required'],
      trim: true,
      maxlength: [300, 'Venue cannot exceed 300 characters'],
    },
    onlineLink: {
      type: String,
      default: '',
      trim: true,
    },
    organizerName: {
      type: String,
      required: [true, 'Organizer name is required'],
      trim: true,
    },
    contactEmail: {
      type: String,
      required: [true, 'Contact email is required'],
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid contact email'],
    },
    contactPhone: {
      type: String,
      required: [true, 'Contact phone is required'],
      trim: true,
    },
    bannerUrl: {
      type: String,
      default: '',
      trim: true,
    },
    logoUrl: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: ['draft', 'published', 'closed', 'cancelled', 'taken_down'],
      default: 'draft',
      index: true,
    },
    takedownReason: {
      type: String,
      default: '',
      trim: true,
    },
    maxRegistrationLimit: {
      type: Number,
      default: null,
      min: [1, 'Maximum registration limit must be at least 1'],
    },
    registrationStartDate: {
      type: Date,
      default: null,
    },
    registrationEndDate: {
      type: Date,
      default: null,
    },
    registrationCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

eventSchema.index({ organizationId: 1, createdAt: -1 });
eventSchema.index({ status: 1, eventDate: 1 });

module.exports = mongoose.model('Event', eventSchema);
