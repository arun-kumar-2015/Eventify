const express = require('express');
const { protect, requireAdmin } = require('../middleware/authMiddleware');
const {
  getAdminStats,
  getAllOrganizations,
  getOrganizationDetails,
  toggleOrganizationStatus,
  getAllEventsAdmin,
  takedownOrRestoreEvent,
} = require('../controllers/adminController');

const router = express.Router();

router.use(protect, requireAdmin);

router.get('/stats', getAdminStats);
router.get('/organizations', getAllOrganizations);
router.get('/organizations/:id', getOrganizationDetails);
router.patch('/organizations/:id/status', toggleOrganizationStatus);
router.get('/events', getAllEventsAdmin);
router.patch('/events/:id/takedown', takedownOrRestoreEvent);

module.exports = router;
