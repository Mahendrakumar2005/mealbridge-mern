const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const surplusController = require('../controllers/surplusController');

router.post('/reserve', auth, surplusController.reserveSurplus);
router.patch('/:id/cancel', auth, surplusController.cancelReservation);
router.patch('/:id/collect', auth, surplusController.collectReservation);

module.exports = router;
