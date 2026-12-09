const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_super_secret_jwt_key_for_eventify_12345';
process.env.ADMIN_EMAIL = 'admin@eventify.app';
process.env.ADMIN_PASSWORD = 'Admin@Eventify2026!';

const app = require('../app');
const { ensureDefaultAdmin } = require('../utils/seed');

let mongod;
let orgAToken;
let orgBToken;
let adminToken;
let eventAId;
let eventASlug;
let vipTicketId;
let generalTicketId;
let createdRegId;

describe('Eventify Full Acceptance & Security Test Suite', () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri(), { dbName: 'eventify' });
    assert.equal(mongoose.connection.name, 'eventify');
    await ensureDefaultAdmin();
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('Step 1: Organization A & B register and log in with bcrypt + JWT', async () => {
    const resA = await request(app).post('/api/auth/register').send({
      organizationName: 'Alpha Tech Guild',
      email: 'alpha@techguild.org',
      phone: '+91 9876543210',
      password: 'Password@123',
      description: 'Engineering community hosting hackathons and workshops.',
    });
    assert.equal(resA.status, 201);
    assert.ok(resA.body.token);
    orgAToken = resA.body.token;

    const loginA = await request(app).post('/api/auth/login').send({
      email: 'alpha@techguild.org',
      password: 'Password@123',
    });
    assert.equal(loginA.status, 200);
    assert.ok(loginA.body.token);

    const resB = await request(app).post('/api/auth/register').send({
      organizationName: 'Beta Design Labs',
      email: 'beta@designlabs.org',
      phone: '+91 9123456780',
      password: 'Password@123',
      description: 'Product design events.',
    });
    assert.equal(resB.status, 201);
    orgBToken = resB.body.token;
  });

  it('Step 2 & 3: Organization A views dashboard and creates an event', async () => {
    const dashBefore = await request(app)
      .get('/api/organizations/dashboard')
      .set('Authorization', `Bearer ${orgAToken}`);
    assert.equal(dashBefore.status, 200);
    assert.equal(dashBefore.body.stats.totalEvents, 0);

    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 15);

    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${orgAToken}`)
      .send({
        title: 'TechFest 2027',
        description: 'Annual developer summit with workshops and keynotes.',
        category: 'Tech Fest',
        eventDate: futureDate.toISOString(),
        startTime: '09:00 AM',
        endTime: '05:00 PM',
        mode: 'offline',
        venue: 'Convention Center, Bengaluru',
        organizerName: 'Arun Yadav',
        contactEmail: 'alpha@techguild.org',
        contactPhone: '+91 9876543210',
      });

    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.event.slug, 'techfest-2027');
    assert.ok(createRes.body.landingPage);
    assert.ok(createRes.body.registrationForm);
    assert.equal(createRes.body.ticketCategories.length, 1);

    eventAId = createRes.body.event._id;
    eventASlug = createRes.body.event.slug;
    generalTicketId = createRes.body.ticketCategories[0]._id;
  });

  it('Step 17 (Security): Organization B cannot view or mutate Organization A event', async () => {
    const getRes = await request(app)
      .get(`/api/events/${eventAId}`)
      .set('Authorization', `Bearer ${orgBToken}`);
    assert.equal(getRes.status, 403);

    const putRes = await request(app)
      .put(`/api/events/${eventAId}`)
      .set('Authorization', `Bearer ${orgBToken}`)
      .send({ title: 'Hijacked Event' });
    assert.equal(putRes.status, 403);

    const participantsRes = await request(app)
      .get(`/api/events/${eventAId}/participants`)
      .set('Authorization', `Bearer ${orgBToken}`);
    assert.equal(participantsRes.status, 403);
  });

  it('Step 4: Landing page builder saves reordered & customized sections', async () => {
    const lpGet = await request(app)
      .get(`/api/events/${eventAId}/landing-page`)
      .set('Authorization', `Bearer ${orgAToken}`);
    assert.equal(lpGet.status, 200);

    const sections = lpGet.body.landingPage.sections;
    // Move second section to third and customize hero heading
    sections[0].data.heading = 'Welcome to TechFest 2027!';
    const swapped = [sections[0], sections[2], sections[1], ...sections.slice(3)];

    const lpPut = await request(app)
      .put(`/api/events/${eventAId}/landing-page`)
      .set('Authorization', `Bearer ${orgAToken}`)
      .send({
        theme: { primaryColor: '#2563EB', fontFamily: 'Plus Jakarta Sans' },
        sections: swapped,
      });

    assert.equal(lpPut.status, 200);
    assert.equal(lpPut.body.landingPage.theme.primaryColor, '#2563EB');
    assert.equal(lpPut.body.landingPage.sections[0].data.heading, 'Welcome to TechFest 2027!');
    assert.equal(lpPut.body.landingPage.sections[1].type, sections[2].type);
  });

  it('Step 5: Dynamic registration form builder saves custom fields', async () => {
    const formPut = await request(app)
      .put(`/api/events/${eventAId}/registration-form`)
      .set('Authorization', `Bearer ${orgAToken}`)
      .send({
        fields: [
          { id: 'f1', name: 'full_name', label: 'Full Name', type: 'short_text', required: true },
          { id: 'f2', name: 'email', label: 'Email', type: 'email', required: true },
          { id: 'f3', name: 'phone', label: 'Phone', type: 'phone', required: true },
          {
            id: 'f4',
            name: 'tshirt_size',
            label: 'T-Shirt Size',
            type: 'dropdown',
            required: true,
            options: ['S', 'M', 'L', 'XL'],
          },
          {
            id: 'f5',
            name: 'tracks',
            label: 'Interested Tracks',
            type: 'checkbox',
            required: false,
            options: ['AI', 'Cloud', 'Web'],
          },
        ],
      });

    assert.equal(formPut.status, 200);
    assert.equal(formPut.body.registrationForm.fields.length, 5);
  });

  it('Step 6: Create ticket category with limited capacity & enforce free price', async () => {
    const ticketRes = await request(app)
      .post(`/api/events/${eventAId}/tickets`)
      .set('Authorization', `Bearer ${orgAToken}`)
      .send({
        name: 'VIP Pass',
        description: 'Limited VIP seats',
        totalQuantity: 1,
      });
    assert.equal(ticketRes.status, 201);
    assert.equal(ticketRes.body.ticketCategory.price, 0);
    vipTicketId = ticketRes.body.ticketCategory._id;
  });

  it('Step 7 & 8: Draft event is hidden publicly; publishing exposes public URL', async () => {
    const draftPublic = await request(app).get(`/api/public/events/${eventASlug}`);
    assert.equal(draftPublic.status, 404);

    const publishRes = await request(app)
      .patch(`/api/events/${eventAId}/status`)
      .set('Authorization', `Bearer ${orgAToken}`)
      .send({ status: 'published' });
    assert.equal(publishRes.status, 200);
    assert.equal(publishRes.body.event.status, 'published');

    const livePublic = await request(app).get(`/api/public/events/${eventASlug}`);
    assert.equal(livePublic.status, 200);
    assert.equal(livePublic.body.event.title, 'TechFest 2027');
    assert.equal(livePublic.body.registrationState.isOpen, true);
  });

  it('Step 9–13: Visitor registers, validation runs, capacity & duplicate checks prevent overbooking', async () => {
    // Missing required T-shirt size fails validation
    const invalidReg = await request(app)
      .post(`/api/public/events/${eventASlug}/register`)
      .send({
        ticketCategoryId: vipTicketId,
        responses: {
          full_name: 'Priya Sharma',
          email: 'priya@example.com',
          phone: '+91 9988776655',
        },
      });
    assert.equal(invalidReg.status, 400);

    // Valid registration succeeds and generates Registration ID + QR code
    const validReg = await request(app)
      .post(`/api/public/events/${eventASlug}/register`)
      .send({
        ticketCategoryId: vipTicketId,
        responses: {
          full_name: 'Priya Sharma',
          email: 'priya@example.com',
          phone: '+91 9988776655',
          tshirt_size: 'M',
          tracks: ['AI', 'Web'],
        },
      });
    assert.equal(validReg.status, 201);
    assert.match(validReg.body.registration.registrationId, /^EVT-\d{4}-[A-F0-9]{6}$/);
    assert.ok(validReg.body.registration.qrCodeDataUrl.startsWith('data:image/png;base64,'));
    createdRegId = validReg.body.registration.registrationId;

    // Duplicate email rejected
    const dupReg = await request(app)
      .post(`/api/public/events/${eventASlug}/register`)
      .send({
        ticketCategoryId: generalTicketId,
        responses: {
          full_name: 'Priya Sharma',
          email: 'priya@example.com',
          phone: '+91 9988776655',
          tshirt_size: 'M',
        },
      });
    assert.equal(dupReg.status, 409);

    // VIP Pass (qty 1) is now sold out — second visitor attempting VIP Pass is blocked
    const soldOutReg = await request(app)
      .post(`/api/public/events/${eventASlug}/register`)
      .send({
        ticketCategoryId: vipTicketId,
        responses: {
          full_name: 'Rahul Verma',
          email: 'rahul@example.com',
          phone: '+91 9988776600',
          tshirt_size: 'L',
        },
      });
    assert.equal(soldOutReg.status, 409);

    // Concurrent requests test: create a 2-seat Limited Pass and fire 5 simultaneous registrations
    const limitedTicketRes = await request(app)
      .post(`/api/events/${eventAId}/tickets`)
      .set('Authorization', `Bearer ${orgAToken}`)
      .send({
        name: 'Early Bird Pass',
        description: 'Strictly 2 seats',
        totalQuantity: 2,
      });
    assert.equal(limitedTicketRes.status, 201);
    const limitedTicketId = limitedTicketRes.body.ticketCategory._id;

    const concurrentAttempts = await Promise.all(
      [1, 2, 3, 4, 5].map((n) =>
        request(app)
          .post(`/api/public/events/${eventASlug}/register`)
          .send({
            ticketCategoryId: limitedTicketId,
            responses: {
              full_name: `Concurrent User ${n}`,
              email: `concurrent${n}@example.com`,
              phone: `+91 900000000${n}`,
              tshirt_size: 'M',
            },
          })
      )
    );
    const successes = concurrentAttempts.filter((r) => r.status === 201);
    const rejected = concurrentAttempts.filter((r) => r.status === 409);
    assert.equal(successes.length, 2, 'Exactly 2 concurrent registrations should succeed');
    assert.equal(rejected.length, 3, 'Remaining 3 concurrent attempts must be rejected');

    // Verify confirmation retrieval endpoint works
    const confirmGet = await request(app).get(`/api/public/registrations/${createdRegId}`);
    assert.equal(confirmGet.status, 200);
    assert.equal(confirmGet.body.registration.participantName, 'Priya Sharma');
  });

  it('Step 14 & 15: Organization views, searches, filters, and exports participants CSV', async () => {
    const listRes = await request(app)
      .get(`/api/events/${eventAId}/participants?search=Priya`)
      .set('Authorization', `Bearer ${orgAToken}`);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.participants.length, 1);
    assert.equal(listRes.body.stats.totalRegistrations, 3);

    const csvRes = await request(app)
      .get(`/api/events/${eventAId}/participants/export`)
      .set('Authorization', `Bearer ${orgAToken}`);
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.headers['content-type'], /text\/csv/);
    assert.ok(csvRes.text.includes('Priya Sharma'));
    assert.ok(csvRes.text.includes('T-Shirt Size'));
  });

  it('Step 16 & 17: Admin logs in separately, manages orgs/events; org blocked from admin routes', async () => {
    // Org cannot access admin routes
    const orgToAdmin = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${orgAToken}`);
    assert.equal(orgToAdmin.status, 403);

    const adminLogin = await request(app).post('/api/auth/admin/login').send({
      email: 'admin@eventify.app',
      password: 'Admin@Eventify2026!',
    });
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.body.token;

    const statsRes = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(statsRes.status, 200);
    assert.equal(statsRes.body.stats.totalOrganizations, 2);
    assert.equal(statsRes.body.stats.totalEvents, 1);
    assert.equal(statsRes.body.stats.totalRegistrations, 3);

    // Admin takes down event
    const takedownRes = await request(app)
      .patch(`/api/admin/events/${eventAId}/takedown`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ action: 'takedown', reason: 'Policy test' });
    assert.equal(takedownRes.status, 200);
    assert.equal(takedownRes.body.event.status, 'taken_down');

    // Public route now returns 404
    const afterTakedown = await request(app).get(`/api/public/events/${eventASlug}`);
    assert.equal(afterTakedown.status, 404);

    // Registration deadline enforcement on a separate event
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 10);
    const pastDeadline = new Date();
    pastDeadline.setDate(pastDeadline.getDate() - 1);

    const deadlineEventRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${orgAToken}`)
      .send({
        title: 'Closed Deadline Workshop',
        description: 'Testing deadline enforcement.',
        category: 'Workshop',
        eventDate: futureDate.toISOString(),
        startTime: '10:00 AM',
        endTime: '12:00 PM',
        mode: 'online',
        venue: 'Zoom',
        organizerName: 'Alpha Host',
        contactEmail: 'alpha@techguild.org',
        contactPhone: '+91 9876543210',
        registrationEndDate: pastDeadline.toISOString(),
      });
    assert.equal(deadlineEventRes.status, 201);
    const dSlug = deadlineEventRes.body.event.slug;
    const dId = deadlineEventRes.body.event._id;
    const dTicketId = deadlineEventRes.body.ticketCategories[0]._id;

    await request(app)
      .patch(`/api/events/${dId}/status`)
      .set('Authorization', `Bearer ${orgAToken}`)
      .send({ status: 'published' });

    const expiredAttempt = await request(app)
      .post(`/api/public/events/${dSlug}/register`)
      .send({
        ticketCategoryId: dTicketId,
        responses: { full_name: 'Late Visitor', email: 'late@example.com', phone: '+91 9999999999' },
      });
    assert.equal(expiredAttempt.status, 400);

    // Edit & delete event check
    const editRes = await request(app)
      .put(`/api/events/${dId}`)
      .set('Authorization', `Bearer ${orgAToken}`)
      .send({ title: 'Updated Deadline Workshop' });
    assert.equal(editRes.status, 200);
    assert.equal(editRes.body.event.title, 'Updated Deadline Workshop');

    const delRes = await request(app)
      .delete(`/api/events/${dId}`)
      .set('Authorization', `Bearer ${orgAToken}`);
    assert.equal(delRes.status, 200);

    // Admin deactivates Organization B -> Org B cannot log in or access dashboard
    const orgsList = await request(app)
      .get('/api/admin/organizations?search=Beta')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(orgsList.status, 200);
    const orgBId = orgsList.body.organizations[0]._id;

    const deactRes = await request(app)
      .patch(`/api/admin/organizations/${orgBId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    assert.equal(deactRes.status, 200);

    const orgBBlocked = await request(app)
      .get('/api/organizations/dashboard')
      .set('Authorization', `Bearer ${orgBToken}`);
    assert.equal(orgBBlocked.status, 403);
  });
});
