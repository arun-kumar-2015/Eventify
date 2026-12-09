const express = require('express');
const upload = require('../middleware/uploadMiddleware');
const {
  protect,
  requireOrganization,
  verifyEventOwnership,
} = require('../middleware/authMiddleware');
const {
  createEvent,
  getMyEvents,
  getEventById,
  updateEvent,
  updateEventStatus,
  deleteEvent,
} = require('../controllers/eventController');

const landingPageRoutes = require('./landingPageRoutes');
const registrationFormRoutes = require('./registrationFormRoutes');
const ticketCategoryRoutes = require('./ticketCategoryRoutes');
const {
  getEventParticipants,
  exportEventParticipantsCsv,
} = require('../controllers/participantController');

const router = express.Router();

router.use(protect, requireOrganization);

const eventMediaUpload = upload.fields([
  { name: 'banner', maxCount: 1 },
  { name: 'logo', maxCount: 1 },
]);

router.route('/').get(getMyEvents).post(eventMediaUpload, createEvent);

router
  .route('/:id')
  .get(verifyEventOwnership, getEventById)
  .put(verifyEventOwnership, eventMediaUpload, updateEvent)
  .delete(verifyEventOwnership, deleteEvent);

router.patch('/:id/status', verifyEventOwnership, updateEventStatus);

// Nested event modules (protected + ownership verified)
router.use('/:eventId/landing-page', verifyEventOwnership, landingPageRoutes);
router.use('/:eventId/registration-form', verifyEventOwnership, registrationFormRoutes);
router.use('/:eventId/tickets', verifyEventOwnership, ticketCategoryRoutes);
router.get('/:eventId/participants', verifyEventOwnership, getEventParticipants);
router.get('/:eventId/participants/export', verifyEventOwnership, exportEventParticipantsCsv);

module.exports = router;
