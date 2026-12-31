const express = require('express');
const cors = require('cors');

// Import Middleware & Routes
const { generalLimiter } = require('./middleware/ratelimiters');
const authRoutes = require('./routes/auth-routes');
const aiRoutes = require('./routes/ai-routes');
const briefRoutes = require('./routes/brief-history-routes');

const app = express();

// Request logging
app.use((req, res, next) => {
    console.log('Incoming request:', req.method, req.url);
    next();
});

// Core Middleware
app.use(cors());
app.use(express.json());
app.use(generalLimiter);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/briefs', briefRoutes);

// Health Check
app.get('/', (req, res) => {
    res.status(200).json({
        message: 'BriefReady API is running successfully!',
        status: 'OK'
    });
});

module.exports = app;