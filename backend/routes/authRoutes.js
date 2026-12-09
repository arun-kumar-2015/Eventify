const express = require('express');
const upload = require('../middleware/uploadMiddleware');
const { protect } = require('../middleware/authMiddleware');
const {
  registerOrganization,
  loginOrganization,
  loginAdmin,
  getMe,
  logout,
} = require('../controllers/authController');

const router = express.Router();

router.post('/register', upload.single('logo'), registerOrganization);
router.post('/login', loginOrganization);
router.post('/admin/login', loginAdmin);
router.get('/me', protect, getMe);
router.post('/logout', protect, logout);

module.exports = router;
