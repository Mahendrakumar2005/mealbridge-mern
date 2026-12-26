const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const role = require('../middleware/role');
const surplusController = require('../controllers/surplusController');

router.get('/', surplusController.getSurplusListings);
router.get('/:id', surplusController.getSurplusListingById);
router.post('/', auth, role('owner'), surplusController.createSurplusListing);
router.patch('/:id', auth, surplusController.updateSurplusListing);
router.delete('/:id', auth, surplusController.deleteSurplusListing);
router.patch('/:id/toggle', auth, surplusController.toggleSurplusStatus);
router.post('/reserve', auth, surplusController.reserveSurplus);
router.patch('/:id/cancel', auth, surplusController.cancelReservation);
router.patch('/:id/collect', auth, surplusController.collectReservation);

module.exports = router;
