const express = require('express');
const { protect, requireOrganization } = require('../middleware/authMiddleware');
const { getParticipantById } = require('../controllers/participantController');

const router = express.Router();

router.use(protect, requireOrganization);

router.get('/:id', getParticipantById);

module.exports = router;
