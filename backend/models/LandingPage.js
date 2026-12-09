const mongoose = require('mongoose');

const landingSectionSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      required: true,
      enum: [
        'hero',
        'about',
        'highlights',
        'schedule',
        'speakers',
        'sponsors',
        'venue',
        'faq',
        'contact',
        'registration',
      ],
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    enabled: {
      type: Boolean,
      default: true,
    },
    data: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { _id: false }
);

const landingPageSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      unique: true,
      index: true,
    },
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    templateName: {
      type: String,
      default: 'modern-saas',
      enum: ['modern-saas', 'conference-bold', 'minimal-clean'],
    },
    theme: {
      primaryColor: { type: String, default: '#4F46E5' },
      secondaryColor: { type: String, default: '#0F172A' },
      accentColor: { type: String, default: '#10B981' },
      backgroundColor: { type: String, default: '#FFFFFF' },
      surfaceColor: { type: String, default: '#F8FAFC' },
      textColor: { type: String, default: '#0F172A' },
      fontFamily: {
        type: String,
        default: 'Inter',
        enum: ['Inter', 'Plus Jakarta Sans', 'Poppins', 'Merriweather', 'JetBrains Mono'],
      },
      buttonRadius: {
        type: String,
        default: 'rounded-lg',
        enum: ['rounded-none', 'rounded-lg', 'rounded-full'],
      },
    },
    galleryImages: {
      type: [String],
      default: [],
    },
    sections: {
      type: [landingSectionSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('LandingPage', landingPageSchema);
