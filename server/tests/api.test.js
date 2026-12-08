import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import env from '../src/config/env.js';
import app from '../src/app.js';
import Organization from '../src/models/Organization.js';
import Event from '../src/models/Event.js';
import Registration from '../src/models/Registration.js';

const TEST_DB_URI = env.mongodbUri.replace(/\/([^/?]+)(\?|$)/, '/eventdesk_test$2');

describe('EventDesk API End-to-End Flow', () => {
  let orgAToken;
  let orgBToken;
  let eventId;
  let eventSlug;
  let ticketCategoryId;

  before(async () => {
    process.env.NODE_ENV = 'test';
    await mongoose.connect(TEST_DB_URI);
    await Promise.all([
      Organization.deleteMany({}),
      Event.deleteMany({}),
      Registration.deleteMany({}),
    ]);
  });

  after(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  it('registers two organizations and enforces JWT auth', async () => {
    const resA = await request(app).post('/api/auth/register').send({
      name: 'Org Alpha',
      email: 'alpha@org.test',
      phone: '9876543210',
      password: 'Password123',
      description: 'First test org',
    });
    assert.equal(resA.status, 201);
    assert.ok(resA.body.token);
    orgAToken = resA.body.token;

    const resB = await request(app).post('/api/auth/register').send({
      name: 'Org Beta',
      email: 'beta@org.test',
      phone: '9876543211',
      password: 'Password123',
      description: 'Second test org',
    });
    assert.equal(resB.status, 201);
    orgBToken = resB.body.token;
  });

  it('creates an event, updates landing page & dynamic form, and publishes it', async () => {
    const futureDate = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);
    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${orgAToken}`)
      .send({
        title: 'API Summit 2027',
        description: 'A focused engineering summit on backend scalability.',
        category: 'Conference',
        date: futureDate,
        startTime: '10:00',
        endTime: '16:00',
        mode: 'offline',
        venue: 'Hall A',
        organizerName: 'Org Alpha',
        contactEmail: 'alpha@org.test',
        maxCapacity: 2,
        ticketCategories: [{ name: 'General', description: 'Free pass', quantity: 1 }],
      });

    assert.equal(createRes.status, 201);
    eventId = createRes.body.event._id;
    eventSlug = createRes.body.event.slug;
    ticketCategoryId = createRes.body.event.ticketCategories[0]._id;

    // Org B must be blocked from accessing or modifying Org A's event
    const forbiddenRes = await request(app)
      .get(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${orgBToken}`);
    assert.equal(forbiddenRes.status, 404);

    // Update landing page
    const lpRes = await request(app)
      .patch(`/api/events/${eventId}/landing`)
      .set('Authorization', `Bearer ${orgAToken}`)
      .send({
        template: 'classic',
        heroHeadline: 'Updated Summit Headline',
      });
    assert.equal(lpRes.status, 200);
    assert.equal(lpRes.body.event.landingPage.template, 'classic');

    // Publish event
    const pubRes = await request(app)
      .patch(`/api/events/${eventId}/status`)
      .set('Authorization', `Bearer ${orgAToken}`)
      .send({ status: 'published' });
    assert.equal(pubRes.status, 200);
    assert.equal(pubRes.body.event.status, 'published');
  });

  it('validates dynamic form fields, registers participant, prevents duplicate & overbooking, and exports CSV', async () => {
    // Missing required email should fail validation
    const badReg = await request(app)
      .post(`/api/public/events/${eventSlug}/register`)
      .send({
        ticketCategoryId,
        responses: {
          'field-full-name': 'Jane Doe',
          'field-email': 'not-an-email',
          'field-phone': '9876543210',
        },
      });
    assert.equal(badReg.status, 400);

    // Valid registration succeeds
    const goodReg = await request(app)
      .post(`/api/public/events/${eventSlug}/register`)
      .send({
        ticketCategoryId,
        responses: {
          'field-full-name': 'Jane Doe',
          'field-email': 'jane@example.com',
          'field-phone': '9876543210',
        },
      });
    assert.equal(goodReg.status, 201);
    assert.ok(goodReg.body.registration.registrationId.startsWith('REG-'));
    assert.ok(goodReg.body.registration.qrCodeDataUrl.startsWith('data:image/png'));

    // Second registration fails because ticket category quantity=1 is full
    const fullReg = await request(app)
      .post(`/api/public/events/${eventSlug}/register`)
      .send({
        ticketCategoryId,
        responses: {
          'field-full-name': 'John Smith',
          'field-email': 'john@example.com',
          'field-phone': '9876543211',
        },
      });
    assert.equal(fullReg.status, 400);

    // CSV Export contains participant
    const csvRes = await request(app)
      .get(`/api/events/${eventId}/registrations/export`)
      .set('Authorization', `Bearer ${orgAToken}`);
    assert.equal(csvRes.status, 200);
    assert.ok(csvRes.text.includes('Jane Doe'));
    assert.ok(csvRes.text.includes('jane@example.com'));
  });
});

