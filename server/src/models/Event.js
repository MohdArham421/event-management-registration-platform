import mongoose from 'mongoose';

const ticketCategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, default: '', maxlength: 250 },
    quantity: { type: Number, required: true, min: 1 },
    registeredCount: { type: Number, default: 0, min: 0 },
  },
  { _id: true }
);

const landingSectionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    type: {
      type: String,
      required: true,
      enum: ['about', 'schedule', 'speakers', 'sponsors', 'venue', 'faqs', 'contact'],
    },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    enabled: { type: Boolean, default: true },
    content: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { _id: false }
);

const formFieldSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true, trim: true, maxlength: 100 },
    type: {
      type: String,
      required: true,
      enum: [
        'short_text',
        'long_text',
        'email',
        'phone',
        'number',
        'dropdown',
        'radio',
        'checkbox',
        'date',
        'file',
      ],
    },
    required: { type: Boolean, default: false },
    placeholder: { type: String, default: '' },
    options: { type: [String], default: [] },
    validation: {
      minLength: { type: Number },
      maxLength: { type: Number },
      min: { type: Number },
      max: { type: Number },
    },
  },
  { _id: false }
);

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
      maxlength: 150,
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
      maxlength: 4000,
    },
    category: {
      type: String,
      required: [true, 'Event category is required'],
      trim: true,
      maxlength: 60,
    },
    date: {
      type: Date,
      required: [true, 'Event date is required'],
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required'],
    },
    endTime: {
      type: String,
      required: [true, 'End time is required'],
    },
    mode: {
      type: String,
      enum: ['online', 'offline', 'hybrid'],
      default: 'offline',
    },
    venue: {
      type: String,
      required: [true, 'Venue or meeting link is required'],
      trim: true,
      maxlength: 300,
    },
    organizerName: {
      type: String,
      required: [true, 'Organizer details are required'],
      trim: true,
      maxlength: 120,
    },
    contactEmail: {
      type: String,
      required: [true, 'Contact email is required'],
      trim: true,
      lowercase: true,
    },
    contactPhone: {
      type: String,
      default: '',
      trim: true,
    },
    bannerUrl: { type: String, default: '' },
    logoUrl: { type: String, default: '' },
    galleryImages: { type: [String], default: [] },
    promoVideoUrl: { type: String, default: '' },

    status: {
      type: String,
      enum: ['draft', 'published', 'closed', 'cancelled'],
      default: 'draft',
      index: true,
    },
    isTakenDown: {
      type: Boolean,
      default: false,
    },
    takenDownReason: {
      type: String,
      default: '',
    },

    registrationStartDate: {
      type: Date,
      default: () => new Date(),
    },
    registrationEndDate: {
      type: Date,
      required: true,
    },
    maxCapacity: {
      type: Number,
      required: true,
      min: 1,
    },
    totalRegistered: {
      type: Number,
      default: 0,
      min: 0,
    },
    ticketCategories: {
      type: [ticketCategorySchema],
      default: [],
    },

    landingPage: {
      template: {
        type: String,
        enum: ['modern', 'classic'],
        default: 'modern',
      },
      theme: {
        primaryColor: { type: String, default: '#4f46e5' },
        accentColor: { type: String, default: '#0ea5e9' },
        backgroundColor: { type: String, default: '#f8fafc' },
        fontFamily: { type: String, default: 'Inter' },
      },
      heroHeadline: { type: String, default: '' },
      heroSubtitle: { type: String, default: '' },
      highlights: { type: [String], default: [] },
      customBannerUrl: { type: String, default: '' },
      sections: { type: [landingSectionSchema], default: [] },
    },

    formFields: {
      type: [formFieldSchema],
      default: [],
    },
  },
  { timestamps: true }
);

export function createDefaultLandingPage(eventData = {}) {
  return {
    template: 'modern',
    theme: {
      primaryColor: '#4f46e5',
      accentColor: '#0ea5e9',
      backgroundColor: '#f8fafc',
      fontFamily: 'Inter',
    },
    heroHeadline: eventData.title || 'Welcome to Our Event',
    heroSubtitle: eventData.description ? eventData.description.slice(0, 160) : '',
    highlights: [
      'Free entry with instant confirmation',
      'Curated sessions and networking',
      'Digital pass with QR verification',
    ],
    customBannerUrl: eventData.bannerUrl || '',
    sections: [
      {
        id: 'sec-about',
        type: 'about',
        title: 'About the Event',
        enabled: true,
        content: {
          body: eventData.description || 'Join us for an engaging experience with peers and industry experts.',
        },
      },
      {
        id: 'sec-schedule',
        type: 'schedule',
        title: 'Event Schedule',
        enabled: true,
        content: {
          items: [
            { time: eventData.startTime || '10:00 AM', title: 'Check-in & Welcome', speaker: 'Organizing Team' },
            { time: '11:00 AM', title: 'Keynote Session', speaker: 'Featured Speaker' },
          ],
        },
      },
      {
        id: 'sec-speakers',
        type: 'speakers',
        title: 'Speakers & Guests',
        enabled: true,
        content: {
          items: [
            { name: 'Guest Speaker', role: 'Industry Leader', bio: 'Sharing insights and practical lessons.' },
          ],
        },
      },
      {
        id: 'sec-sponsors',
        type: 'sponsors',
        title: 'Sponsors & Partners',
        enabled: false,
        content: {
          items: [{ name: 'Community Partner', tier: 'Gold' }],
        },
      },
      {
        id: 'sec-venue',
        type: 'venue',
        title: 'Venue Details',
        enabled: true,
        content: {
          address: eventData.venue || 'Main Auditorium',
          instructions: 'Doors open 30 minutes before the start time.',
        },
      },
      {
        id: 'sec-faqs',
        type: 'faqs',
        title: 'FAQs',
        enabled: true,
        content: {
          items: [
            {
              question: 'Is there any registration fee?',
              answer: 'No, all ticket categories for this event are completely free.',
            },
          ],
        },
      },
      {
        id: 'sec-contact',
        type: 'contact',
        title: 'Contact Information',
        enabled: true,
        content: {
          email: eventData.contactEmail || '',
          phone: eventData.contactPhone || '',
          note: 'Reach out to the organizing team for any event queries.',
        },
      },
    ],
  };
}

export function createDefaultFormFields() {
  return [
    {
      id: 'field-full-name',
      label: 'Full Name',
      type: 'short_text',
      required: true,
      placeholder: 'Enter your full name',
      options: [],
      validation: { minLength: 2, maxLength: 100 },
    },
    {
      id: 'field-email',
      label: 'Email Address',
      type: 'email',
      required: true,
      placeholder: 'you@example.com',
      options: [],
      validation: {},
    },
    {
      id: 'field-phone',
      label: 'Phone Number',
      type: 'phone',
      required: true,
      placeholder: '+91 9876543210',
      options: [],
      validation: {},
    },
  ];
}

export default mongoose.model('Event', eventSchema);

