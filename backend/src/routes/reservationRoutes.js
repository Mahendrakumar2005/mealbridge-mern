const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const role = require('../middleware/role');
const surplusController = require('../controllers/surplusController');
const { validate, surplusReserveSchema } = require('../validators/surplusValidator');

router.get('/', auth, surplusController.getReservations);
router.post('/reserve', auth, role('customer'), validate(surplusReserveSchema), surplusController.reserveSurplus);
router.patch('/:id/cancel', auth, surplusController.cancelReservation);
router.patch('/:id/collect', auth, surplusController.collectReservation);

module.exports = router;
