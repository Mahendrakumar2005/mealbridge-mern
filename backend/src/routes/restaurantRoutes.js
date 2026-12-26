const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const optionalAuth = require('../middleware/optionalAuth');
const role = require('../middleware/role');
const restaurantController = require('../controllers/restaurantController');

router.get('/', optionalAuth, restaurantController.getRestaurants);
router.get('/:id', optionalAuth, restaurantController.getRestaurantById);
router.post('/', auth, role('owner'), restaurantController.createRestaurant);
router.patch('/:id', auth, restaurantController.updateRestaurant);
router.patch('/:id/approve', auth, role('admin'), restaurantController.approveRestaurant);
router.patch('/:id/reject', auth, role('admin'), restaurantController.rejectRestaurant);

module.exports = router;
