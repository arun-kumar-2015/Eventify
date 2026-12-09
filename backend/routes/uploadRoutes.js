const express = require('express');
const upload = require('../middleware/uploadMiddleware');
const { protect, requireOrganization } = require('../middleware/authMiddleware');
const { uploadSingleImage } = require('../controllers/uploadController');

const router = express.Router();

router.post('/image', protect, requireOrganization, upload.single('image'), uploadSingleImage);

module.exports = router;
