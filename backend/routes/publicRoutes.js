const express = require('express');
const {
  getPublicEvents,
  getPublicEventBySlug,
  registerParticipant,
  getRegistrationConfirmation,
} = require('../controllers/publicEventController');

const router = express.Router();

router.get('/events', getPublicEvents);
router.get('/events/:slug', getPublicEventBySlug);
router.post('/events/:slug/register', registerParticipant);
router.get('/registrations/:registrationId', getRegistrationConfirmation);

module.exports = router;
