require('dotenv').config(); // Load environment variables FIRST
const app = require('./app');
const pool = require('./config/db');

const PORT = process.env.PORT || 5000;

// --- Database Connection Test ---
// It's best practice to verify the DB is connected before opening the server to traffic
pool.connect((err, client, release) => {
  if (err) {
    console.error('❌ Database connection error:', err.stack);
  } else {
    console.log('✅ Successfully connected to PostgreSQL Database');
    release(); // Release the client back to the pool
  }
});

// --- Start Server ---
app.listen(PORT, () => {
  console.log(`🚀 BriefReady Server is running on http://localhost:${PORT}`);
});

// --- Graceful Shutdown (Optional but highly recommended) ---
process.on('unhandledRejection', (err) => {
  console.error('Unhandled Rejection:', err.message);
  console.log('Shutting down the server due to unhandled promise rejection');
  process.exit(1);
});