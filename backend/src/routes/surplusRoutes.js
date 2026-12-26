const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const role = require('../middleware/role');
const surplusController = require('../controllers/surplusController');
const { validate, surplusCreateSchema, surplusReserveSchema } = require('../validators/surplusValidator');

router.get('/', surplusController.getSurplusListings);
router.get('/:id', surplusController.getSurplusListingById);
router.post('/', auth, role('owner'), validate(surplusCreateSchema), surplusController.createSurplusListing);
router.patch('/:id', auth, surplusController.updateSurplusListing);
router.delete('/:id', auth, surplusController.deleteSurplusListing);
router.patch('/:id/toggle', auth, surplusController.toggleSurplusStatus);
router.post('/reserve', auth, validate(surplusReserveSchema), surplusController.reserveSurplus);
router.patch('/:id/cancel', auth, surplusController.cancelReservation);
router.patch('/:id/collect', auth, surplusController.collectReservation);

module.exports = router;
