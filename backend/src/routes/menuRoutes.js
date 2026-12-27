const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const optionalAuth = require('../middleware/optionalAuth');
const role = require('../middleware/role');
const menuController = require('../controllers/menuController');

router.get('/', optionalAuth, menuController.getMenuItems);
router.post('/', auth, role('owner'), menuController.createMenuItem);
router.patch('/:id', auth, menuController.updateMenuItem);
router.delete('/:id', auth, menuController.deleteMenuItem);

module.exports = router;
