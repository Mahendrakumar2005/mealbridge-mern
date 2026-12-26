const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const orderController = require('../controllers/orderController');
const { validate, orderSchema } = require('../validators/orderValidator');

router.post('/', auth, validate(orderSchema), orderController.createOrder);
router.get('/', auth, orderController.getOrders);
router.get('/:id', auth, orderController.getOrderById);
router.patch('/:id/status', auth, orderController.updateOrderStatus);
router.patch('/:id/cancel', auth, orderController.cancelOrder);

module.exports = router;
