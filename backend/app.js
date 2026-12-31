const express = require('express');
const cors = require('cors');

// Import Middleware & Routes
const { generalLimiter } = require('./middleware/ratelimiters');
const authRoutes = require('./routes/auth-routes');
const aiRoutes = require('./routes/ai-routes');
const briefRoutes = require('./routes/brief-history-routes');
// Initialize Express
const app = express();

app.use((req, res, next) => {
    console.log('Incoming request:', req.method, req.url);
    next();
});

// --- Core Middleware ---
app.use(cors()); // Allow frontend to communicate with backend
app.use(express.json()); // Parse incoming JSON bodies
app.use(generalLimiter); // Apply general rate limiting to all routes

// --- Routes ---
app.use('/api/auth', authRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/briefs', briefRoutes);
// --- Health Check Route ---
app.get('/', (req, res) => {
  res.status(200).json({ 
    message: 'BriefReady API is running successfully!',
    status: 'OK'
  });
});

// Export the app object (so server.js can use it)
module.exports = app;