const express = require('express');
const trackerController = require('../controllers/trackerController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Every route below requires a valid JWT
router.use(authMiddleware);

router.get('/', trackerController.listKeys);
router.get('/:key', trackerController.getValue);
router.post('/:key', trackerController.setValue);
router.delete('/:key', trackerController.deleteValue);

module.exports = router;
