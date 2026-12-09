const crypto = require('crypto');

const uid = (prefix) => `${prefix}_${crypto.randomBytes(4).toString('hex')}`;

const createDefaultLandingPageData = (event, organization) => {
  const formattedDate = event.eventDate
    ? new Date(event.eventDate).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Upcoming Event';

  return {
    templateName: 'modern-saas',
    theme: {
      primaryColor: '#4F46E5',
      secondaryColor: '#0F172A',
      accentColor: '#10B981',
      backgroundColor: '#FFFFFF',
      surfaceColor: '#F8FAFC',
      textColor: '#0F172A',
      fontFamily: 'Inter',
      buttonRadius: 'rounded-lg',
    },
    galleryImages: [],
    sections: [
      {
        id: uid('sec'),
        type: 'hero',
        title: 'Hero Banner',
        enabled: true,
        data: {
          badge: `${event.category} • Free Registration`,
          heading: event.title,
          subheading:
            event.description?.slice(0, 180) ||
            `Join ${organization?.name || event.organizerName} on ${formattedDate} for an unforgettable experience.`,
          ctaText: 'Register Now — Free',
          bannerImage: event.bannerUrl || '',
          showCountdown: true,
        },
      },
      {
        id: uid('sec'),
        type: 'about',
        title: 'About the Event',
        enabled: true,
        data: {
          heading: `About ${event.title}`,
          content: event.description,
          highlightQuote: `Hosted by ${organization?.name || event.organizerName}`,
        },
      },
      {
        id: uid('sec'),
        type: 'highlights',
        title: 'Event Highlights',
        enabled: true,
        data: {
          heading: 'Why Attend?',
          subtitle: 'Key takeaways and experiences waiting for you',
          items: [
            {
              title: 'Expert-Led Sessions',
              description: 'Learn directly from industry practitioners and leaders.',
            },
            {
              title: 'Hands-On Networking',
              description: 'Connect with peers, builders, and hiring teams.',
            },
            {
              title: 'Free Digital Ticket & QR Pass',
              description: 'Instant registration confirmation and scannable entry pass.',
            },
          ],
        },
      },
      {
        id: uid('sec'),
        type: 'schedule',
        title: 'Event Schedule',
        enabled: true,
        data: {
          heading: 'Agenda & Schedule',
          subtitle: `${formattedDate} • ${event.startTime} – ${event.endTime}`,
          items: [
            {
              time: event.startTime || '09:30 AM',
              title: 'Check-in & Welcome Keynote',
              speaker: event.organizerName,
              description: 'Registration desk opens and opening remarks begin.',
            },
            {
              time: '11:00 AM',
              title: 'Main Session & Interactive Workshop',
              speaker: 'Featured Guests',
              description: 'Deep-dive discussions, live demos, and audience Q&A.',
            },
            {
              time: event.endTime || '04:00 PM',
              title: 'Networking & Closing Notes',
              speaker: event.organizerName,
              description: 'Wrap-up, community networking, and closing remarks.',
            },
          ],
        },
      },
      {
        id: uid('sec'),
        type: 'speakers',
        title: 'Speakers & Guests',
        enabled: true,
        data: {
          heading: 'Featured Speakers',
          subtitle: 'Meet the voices shaping the event',
          items: [
            {
              name: event.organizerName,
              role: 'Event Host & Lead Organizer',
              company: organization?.name || 'Eventify Host',
              bio: 'Leading community initiatives and curating high-impact sessions.',
              imageUrl: '',
            },
          ],
        },
      },
      {
        id: uid('sec'),
        type: 'sponsors',
        title: 'Sponsors & Partners',
        enabled: true,
        data: {
          heading: 'Our Partners & Sponsors',
          subtitle: 'Organizations supporting this initiative',
          items: [
            {
              name: organization?.name || event.organizerName,
              tier: 'Host Partner',
              logoUrl: organization?.logoUrl || event.logoUrl || '',
              website: '',
            },
          ],
        },
      },
      {
        id: uid('sec'),
        type: 'venue',
        title: 'Venue Details',
        enabled: true,
        data: {
          heading: 'Venue & Logistics',
          mode: event.mode,
          venueName: event.venue,
          address: event.venue,
          instructions:
            event.mode === 'online'
              ? 'Joining link will be shared with registered attendees.'
              : 'Please carry your digital QR ticket for smooth entry at the venue.',
          mapLink: '',
        },
      },
      {
        id: uid('sec'),
        type: 'faq',
        title: 'FAQs',
        enabled: true,
        data: {
          heading: 'Frequently Asked Questions',
          items: [
            {
              question: 'Is registration completely free?',
              answer: 'Yes! All ticket categories for this event are 100% free.',
            },
            {
              question: 'Will I receive a confirmation and ticket?',
              answer:
                'Yes, immediately after submitting the form you will receive a unique Registration ID, a downloadable QR ticket, and a confirmation email.',
            },
          ],
        },
      },
      {
        id: uid('sec'),
        type: 'contact',
        title: 'Contact Information',
        enabled: true,
        data: {
          heading: 'Have Questions?',
          organizerName: event.organizerName,
          email: event.contactEmail,
          phone: event.contactPhone,
          note: 'Reach out to our organizing team for queries, accessibility requests, or group attendance.',
        },
      },
      {
        id: uid('sec'),
        type: 'registration',
        title: 'Registration Section',
        enabled: true,
        data: {
          heading: 'Reserve Your Free Spot',
          subheading: 'Select your preferred pass and complete the registration form below.',
        },
      },
    ],
  };
};

const createDefaultRegistrationFormFields = () => [
  {
    id: 'fld_full_name',
    name: 'full_name',
    label: 'Full Name',
    type: 'short_text',
    required: true,
    placeholder: 'Enter your full name',
    helpText: 'Used on your event pass and confirmation email.',
    options: [],
    isSystemCore: true,
  },
  {
    id: 'fld_email',
    name: 'email',
    label: 'Email',
    type: 'email',
    required: true,
    placeholder: 'you@example.com',
    helpText: 'Your ticket and QR pass will be sent here.',
    options: [],
    isSystemCore: true,
  },
  {
    id: 'fld_phone',
    name: 'phone',
    label: 'Phone',
    type: 'phone',
    required: true,
    placeholder: '+91 98765 43210',
    helpText: '',
    options: [],
    isSystemCore: false,
  },
  {
    id: 'fld_college',
    name: 'college_university',
    label: 'College/University',
    type: 'short_text',
    required: false,
    placeholder: 'Your college or university name',
    helpText: '',
    options: [],
    isSystemCore: false,
  },
  {
    id: 'fld_course',
    name: 'course_branch',
    label: 'Course/Branch',
    type: 'short_text',
    required: false,
    placeholder: 'e.g. B.Tech Computer Science',
    helpText: '',
    options: [],
    isSystemCore: false,
  },
  {
    id: 'fld_year',
    name: 'year_of_study',
    label: 'Year of Study',
    type: 'dropdown',
    required: false,
    placeholder: 'Select year',
    helpText: '',
    options: ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgraduate', 'Working Professional'],
    isSystemCore: false,
  },
  {
    id: 'fld_company',
    name: 'company',
    label: 'Company',
    type: 'short_text',
    required: false,
    placeholder: 'Organization or company name',
    helpText: '',
    options: [],
    isSystemCore: false,
  },
  {
    id: 'fld_designation',
    name: 'designation',
    label: 'Designation',
    type: 'short_text',
    required: false,
    placeholder: 'e.g. Software Engineer, Student',
    helpText: '',
    options: [],
    isSystemCore: false,
  },
  {
    id: 'fld_age',
    name: 'age',
    label: 'Age',
    type: 'number',
    required: false,
    placeholder: 'e.g. 21',
    helpText: '',
    options: [],
    isSystemCore: false,
  },
  {
    id: 'fld_gender',
    name: 'gender',
    label: 'Gender',
    type: 'radio',
    required: false,
    placeholder: '',
    helpText: '',
    options: ['Male', 'Female', 'Non-binary', 'Prefer not to say'],
    isSystemCore: false,
  },
  {
    id: 'fld_address',
    name: 'address',
    label: 'Address',
    type: 'long_text',
    required: false,
    placeholder: 'City, State, Country',
    helpText: '',
    options: [],
    isSystemCore: false,
  },
];

module.exports = {
  createDefaultLandingPageData,
  createDefaultRegistrationFormFields,
};
