const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const role = require('../middleware/role');
const analyticsController = require('../controllers/analyticsController');

router.get('/stats', auth, role('admin'), analyticsController.getStats);

module.exports = router;
