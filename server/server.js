const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const { ensureAdminUser } = require('./seed');
const authRoutes = require('./routes/auth');
const applicationRoutes = require('./routes/applications');
const taskRoutes = require('./routes/tasks');
const analyticsRoutes = require('./routes/analytics');
const adminRoutes = require('./routes/admin');

const app = express();
app.use(cors());
app.use(express.json());
dns.setDefaultResultOrder('ipv4first');

mongoose
  .connect(process.env.MONGO_URL)
  .then(async () => {
    console.log('MongoDB connected');
    await ensureAdminUser();
  })
  .catch((err) => console.error('MongoDB connection error:', err));

app.get('/', (req, res) => {
  res.send('Job Tracker API running');
});

app.use('/api/auth', authRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/admin', adminRoutes);

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
