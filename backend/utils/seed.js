require('dotenv').config();
const connectDB = require('../config/db');
const Admin = require('../models/Admin');
const Organization = require('../models/Organization');
const User = require('../models/User');
const Event = require('../models/Event');
const LandingPage = require('../models/LandingPage');
const RegistrationForm = require('../models/RegistrationForm');
const TicketCategory = require('../models/TicketCategory');
const {
  createDefaultLandingPageData,
  createDefaultRegistrationFormFields,
} = require('./defaultTemplates');

const ensureDefaultAdmin = async () => {
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@eventify.app').toLowerCase().trim();
  const existing = await Admin.findOne({ email: adminEmail });
  if (!existing) {
    await Admin.create({
      name: process.env.ADMIN_NAME || 'Platform Admin',
      email: adminEmail,
      password: process.env.ADMIN_PASSWORD || 'Admin@Eventify2026!',
    });
    console.log(`Default platform admin created (${adminEmail})`);
  }
};

const runSeed = async () => {
  await connectDB();
  await ensureDefaultAdmin();

  const demoEmail = 'hello@novatech.org';
  let org = await Organization.findOne({ email: demoEmail });
  if (!org) {
    org = await Organization.create({
      name: 'NovaTech Community',
      email: demoEmail,
      phone: '+91 98765 43210',
      description:
        'A developer & engineering community hosting annual tech summits, workshops, and hackathons across India.',
      logoUrl: '',
    });

    const user = await User.create({
      name: org.name,
      email: demoEmail,
      password: 'Password@123',
      role: 'organization',
      organizationId: org._id,
    });
    org.ownerUserId = user._id;
    await org.save();

    const eventDate = new Date();
    eventDate.setDate(eventDate.getDate() + 30);

    const event = await Event.create({
      organizationId: org._id,
      title: 'TechFest Summit 2027',
      slug: 'techfest-2027',
      description:
        'Join 1,000+ engineers, product designers, and founders for a full-day conference on AI systems, modern web architecture, and cloud-native engineering.',
      category: 'Tech Fest',
      eventDate,
      startTime: '09:30 AM',
      endTime: '05:30 PM',
      mode: 'hybrid',
      venue: 'Bengaluru International Convention Centre & Live Stream',
      organizerName: 'NovaTech Organizing Committee',
      contactEmail: demoEmail,
      contactPhone: '+91 98765 43210',
      status: 'published',
    });

    await Promise.all([
      LandingPage.create({
        eventId: event._id,
        organizationId: org._id,
        ...createDefaultLandingPageData(event, org),
      }),
      RegistrationForm.create({
        eventId: event._id,
        organizationId: org._id,
        fields: createDefaultRegistrationFormFields(),
      }),
      TicketCategory.insertMany([
        {
          eventId: event._id,
          organizationId: org._id,
          name: 'General Pass',
          description: 'Full access to all main stage talks and expo booths.',
          totalQuantity: 250,
          price: 0,
          sortOrder: 0,
        },
        {
          eventId: event._id,
          organizationId: org._id,
          name: 'Student Pass',
          description: 'Complimentary pass for university students with valid ID.',
          totalQuantity: 150,
          price: 0,
          sortOrder: 1,
        },
        {
          eventId: event._id,
          organizationId: org._id,
          name: 'VIP Pass',
          description: 'Priority seating, speaker lounge access, and workshop kit.',
          totalQuantity: 50,
          price: 0,
          sortOrder: 2,
        },
      ]),
    ]);

    console.log('Demo organization & sample published event seeded.');
  }

  process.exit(0);
};

if (require.main === module) {
  runSeed().catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}

module.exports = { ensureDefaultAdmin };
