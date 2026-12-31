
const express = require('express');
const router = express.Router();

const authenticateUser = require('../middleware/auth-middleware');

const {
    createBrief,
    getBriefHistory,
    getBriefById
} = require('../controller/brief-history-controller');

// Save a new brief
router.post('/save-brief', authenticateUser, createBrief);

// Retrieve user's brief history
router.get('/', authenticateUser, getBriefHistory);

// Retrieve a particular brief
router.get('/:id', authenticateUser, getBriefById);

module.exports = router;
