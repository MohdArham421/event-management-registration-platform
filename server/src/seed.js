import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import Organization from './models/Organization.js';
import Event from './models/Event.js';
import Registration from './models/Registration.js';

async function seed() {
  await connectDB();

  const demoEmail = 'events@campusinnovators.org';
  let org = await Organization.findOne({ email: demoEmail });

  if (!org) {
    const passwordHash = await bcrypt.hash('Demo@12345', 10);
    org = await Organization.create({
      name: 'Campus Innovators Guild',
      email: demoEmail,
      phone: '+91 9876543210',
      passwordHash,
      description: 'Student-led engineering and design community hosting annual summits, workshops, and hackathons.',
    });
  }

  const slug = 'techfest-2027';
  const existingEvent = await Event.findOne({ slug });

  if (!existingEvent) {
    const eventDate = new Date();
    eventDate.setDate(eventDate.getDate() + 21);

    const regEndDate = new Date(eventDate);
    regEndDate.setDate(regEndDate.getDate() - 1);

    const event = await Event.create({
      organizationId: org._id,
      title: 'TechFest 2027 — Annual Builders Summit',
      slug,
      description:
        'A full-day gathering of developers, designers, and product builders featuring technical talks, hands-on workshops, and live project showcases.',
      category: 'Conference',
      date: eventDate,
      startTime: '09:30',
      endTime: '17:30',
      mode: 'offline',
      venue: 'Innovation Auditorium, Block C',
      organizerName: 'Campus Innovators Guild',
      contactEmail: demoEmail,
      contactPhone: '+91 9876543210',
      status: 'published',
      registrationStartDate: new Date(Date.now() - 5 * 86400000),
      registrationEndDate: regEndDate,
      maxCapacity: 150,
      totalRegistered: 3,
      ticketCategories: [
        { name: 'General Pass', description: 'Access to all keynotes and expo booths', quantity: 80, registeredCount: 1 },
        { name: 'Student Pass', description: 'Free pass for college & university students', quantity: 50, registeredCount: 2 },
        { name: 'VIP Workshop Pass', description: 'Includes hands-on lab seating', quantity: 20, registeredCount: 0 },
      ],
      landingPage: {
        template: 'modern',
        theme: {
          primaryColor: '#4f46e5',
          accentColor: '#0ea5e9',
          backgroundColor: '#f8fafc',
          fontFamily: 'Space Grotesk',
        },
        heroHeadline: 'Build the Future at TechFest 2027',
        heroSubtitle: 'One day of engineering deep-dives, live demos, and community networking.',
        highlights: [
          '6 technical talks from industry engineers',
          'Hands-on MERN & Cloud architecture workshop',
          'Free digital pass with instant QR check-in',
          'Networking lunch & project showcase',
        ],
        sections: [
          {
            id: 'sec-about',
            type: 'about',
            title: 'About the Event',
            enabled: true,
            content: {
              body: 'TechFest 2027 brings together over 150 student developers and early-career engineers to share practical software engineering lessons and build together.',
            },
          },
          {
            id: 'sec-schedule',
            type: 'schedule',
            title: 'Event Schedule',
            enabled: true,
            content: {
              items: [
                { time: '09:30 AM', title: 'Registration & Morning Coffee', speaker: 'Volunteer Desk' },
                { time: '10:15 AM', title: 'Scaling Real-Time Web Applications', speaker: 'Ananya Verma' },
                { time: '01:30 PM', title: 'Full-Stack Security Workshop', speaker: 'Rohan Mehta' },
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
                { name: 'Ananya Verma', role: 'Staff Engineer, CloudScale', bio: 'Focuses on distributed backend systems and developer tooling.' },
                { name: 'Rohan Mehta', role: 'Lead Architect, FinStack', bio: 'Works on API security, identity, and high-throughput Node services.' },
              ],
            },
          },
          {
            id: 'sec-venue',
            type: 'venue',
            title: 'Venue Details',
            enabled: true,
            content: {
              address: 'Innovation Auditorium, Block C',
              instructions: 'Carry your QR registration pass for quick entry at Gate 2.',
            },
          },
          {
            id: 'sec-faqs',
            type: 'faqs',
            title: 'FAQs',
            enabled: true,
            content: {
              items: [
                { question: 'Is registration completely free?', answer: 'Yes, all pass categories are free of cost.' },
                { question: 'Should I bring a laptop?', answer: 'Recommended if you plan to attend the afternoon workshop.' },
              ],
            },
          },
          {
            id: 'sec-contact',
            type: 'contact',
            title: 'Contact Information',
            enabled: true,
            content: {
              email: demoEmail,
              phone: '+91 9876543210',
              note: 'Reach out to the organizing team for group passes or accessibility requests.',
            },
          },
        ],
      },
      formFields: [
        { id: 'field-full-name', label: 'Full Name', type: 'short_text', required: true, placeholder: 'Enter your full name', options: [], validation: { minLength: 2 } },
        { id: 'field-email', label: 'Email Address', type: 'email', required: true, placeholder: 'you@example.com', options: [], validation: {} },
        { id: 'field-phone', label: 'Phone Number', type: 'phone', required: true, placeholder: '+91 9876543210', options: [], validation: {} },
        { id: 'field-college', label: 'College / Organization', type: 'short_text', required: true, placeholder: 'University or company name', options: [], validation: {} },
        { id: 'field-track', label: 'Primary Track Interest', type: 'dropdown', required: true, placeholder: '', options: ['Full-Stack Web', 'Cloud & DevOps', 'Product Design'], validation: {} },
      ],
    });

    const studentCat = event.ticketCategories.find((c) => c.name === 'Student Pass');
    const generalCat = event.ticketCategories.find((c) => c.name === 'General Pass');

    const sampleParticipants = [
      {
        registrationId: 'REG-2026-DEMO01',
        ticketCategoryId: studentCat._id,
        ticketCategoryName: studentCat.name,
        participantName: 'Aarav Sharma',
        participantEmail: 'aarav.sharma@example.com',
        participantPhone: '+91 9811122233',
        daysAgo: 2,
        track: 'Full-Stack Web',
      },
      {
        registrationId: 'REG-2026-DEMO02',
        ticketCategoryId: studentCat._id,
        ticketCategoryName: studentCat.name,
        participantName: 'Priya Nair',
        participantEmail: 'priya.nair@example.com',
        participantPhone: '+91 9822233344',
        daysAgo: 1,
        track: 'Cloud & DevOps',
      },
      {
        registrationId: 'REG-2026-DEMO03',
        ticketCategoryId: generalCat._id,
        ticketCategoryName: generalCat.name,
        participantName: 'Kabir Patel',
        participantEmail: 'kabir.patel@example.com',
        participantPhone: '+91 9833344455',
        daysAgo: 0,
        track: 'Product Design',
      },
    ];

    for (const p of sampleParticipants) {
      await Registration.create({
        registrationId: p.registrationId,
        eventId: event._id,
        organizationId: org._id,
        ticketCategoryId: p.ticketCategoryId,
        ticketCategoryName: p.ticketCategoryName,
        participantName: p.participantName,
        participantEmail: p.participantEmail,
        participantPhone: p.participantPhone,
        createdAt: new Date(Date.now() - p.daysAgo * 86400000),
        responses: [
          { fieldId: 'field-full-name', label: 'Full Name', type: 'short_text', value: p.participantName },
          { fieldId: 'field-email', label: 'Email Address', type: 'email', value: p.participantEmail },
          { fieldId: 'field-phone', label: 'Phone Number', type: 'phone', value: p.participantPhone },
          { fieldId: 'field-college', label: 'College / Organization', type: 'short_text', value: 'State Engineering Institute' },
          { fieldId: 'field-track', label: 'Primary Track Interest', type: 'dropdown', value: p.track },
        ],
      });
    }
  }

  console.log('Seed completed.');
  console.log(`Demo Organization Login -> Email: ${demoEmail} | Password: Demo@12345`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});

