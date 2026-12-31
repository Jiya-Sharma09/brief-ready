
const express = require('express');
const router = express.Router();

const authenticateUser = require('../middleware/auth-middleware');

const {
    createBrief,
    getBriefHistory,
    getBriefById,
        updateBrief
} = require('../controller/brief-history-controller');

// Save a new brief
router.post('/save-brief', authenticateUser, createBrief);

// Retrieve user's brief history
router.get('/', authenticateUser, getBriefHistory);

// Retrieve a particular brief
router.get('/:id', authenticateUser, getBriefById);

// Update an existing brief
router.patch('/:id', authenticateUser, updateBrief);

module.exports = router;
