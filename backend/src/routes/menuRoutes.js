const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const role = require('../middleware/role');
const menuController = require('../controllers/menuController');

router.get('/', menuController.getMenuItems);
router.post('/', auth, role('owner'), menuController.createMenuItem);
router.patch('/:id', auth, menuController.updateMenuItem);
router.delete('/:id', auth, menuController.deleteMenuItem);

module.exports = router;
