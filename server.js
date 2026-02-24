require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
const { seedEvents } = require('./backend/controllers/eventController');
const eventRoutes = require('./backend/routes/eventRoutes');
const authRoutes = require('./backend/routes/authRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, '.'))); // Serve static frontend files

// Initialize Data (Supabase seeding)
seedEvents().then(() => {
    console.log('Database initialization check complete');
});

// Routes
app.use('/api', authRoutes);
app.use('/api', eventRoutes);

// Start Server
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
