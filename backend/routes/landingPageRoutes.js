const express = require('express');
const {
  getLandingPage,
  updateLandingPage,
} = require('../controllers/landingPageController');

const router = express.Router({ mergeParams: true });

router.route('/').get(getLandingPage).put(updateLandingPage);

module.exports = router;
