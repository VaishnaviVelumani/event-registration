const express = require('express');
const router = express.Router();
const { getEvents, register, getAllRegistrations } = require('../controllers/eventController');

router.get('/events', getEvents);
router.post('/register', register);
router.get('/registrations', getAllRegistrations);

module.exports = router;

