const express = require('express');
const {
  getTicketCategories,
  createTicketCategory,
  updateTicketCategory,
  deleteTicketCategory,
  updateTicketSettings,
} = require('../controllers/ticketCategoryController');

const router = express.Router({ mergeParams: true });

router.route('/').get(getTicketCategories).post(createTicketCategory);
router.put('/settings', updateTicketSettings);
router.route('/:ticketId').put(updateTicketCategory).delete(deleteTicketCategory);

module.exports = router;
