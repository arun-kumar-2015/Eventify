const express = require('express');
const {
  getRegistrationForm,
  updateRegistrationForm,
} = require('../controllers/registrationFormController');

const router = express.Router({ mergeParams: true });

router.route('/').get(getRegistrationForm).put(updateRegistrationForm);

module.exports = router;
