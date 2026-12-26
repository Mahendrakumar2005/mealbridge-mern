const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const role = require('../middleware/role');
const adminController = require('../controllers/adminController');

router.get('/users', auth, role('admin'), adminController.getUsers);
router.patch('/users/:id/status', auth, role('admin'), adminController.updateUserStatus);
router.get('/restaurants', auth, role('admin'), adminController.getRestaurants);
router.patch('/listings/:id/status', auth, role('admin'), adminController.moderateListing);
router.get('/orders', auth, role('admin'), adminController.getOrders);
router.get('/reservations', auth, role('admin'), adminController.getReservations);

module.exports = router;
