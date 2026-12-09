const express = require('express');
const upload = require('../middleware/uploadMiddleware');
const { protect, requireOrganization } = require('../middleware/authMiddleware');
const {
  getDashboardOverview,
  getProfile,
  updateProfile,
} = require('../controllers/organizationController');
const {
  getOrganizationParticipants,
  exportOrganizationParticipantsCsv,
} = require('../controllers/participantController');

const router = express.Router();

router.use(protect, requireOrganization);

router.get('/dashboard', getDashboardOverview);
router.get('/profile', getProfile);
router.put('/profile', upload.single('logo'), updateProfile);
router.get('/participants', getOrganizationParticipants);
router.get('/participants/export', exportOrganizationParticipantsCsv);

module.exports = router;
