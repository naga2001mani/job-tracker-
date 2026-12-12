const dns = require('dns');
const fs = require('fs');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

if (process.platform === 'win32') {
  dns.setServers(['8.8.8.8', '8.8.4.4']);
}
dns.setDefaultResultOrder('ipv4first');

const { ensureAdminUser } = require('./seed');
const authRoutes = require('./routes/auth');
const applicationRoutes = require('./routes/applications');
const taskRoutes = require('./routes/tasks');
const analyticsRoutes = require('./routes/analytics');
const adminRoutes = require('./routes/admin');

const app = express();
app.use(cors());
app.use(express.json());

let dbConnectPromise = null;
let adminSeeded = false;

/**
 * Reuses a cached MongoDB Atlas connection across serverless invocations and local startups.
 */
async function connectDB() {
  if (!process.env.MONGO_URL) {
    throw new Error('MONGO_URL environment variable is not configured');
  }
  if (mongoose.connection.readyState === 1) {
    if (!adminSeeded) {
      await ensureAdminUser();
      adminSeeded = true;
    }
    return mongoose.connection;
  }
  if (!dbConnectPromise) {
    dbConnectPromise = mongoose
      .connect(process.env.MONGO_URL)
      .then(async (conn) => {
        console.log('MongoDB connected');
        if (!adminSeeded) {
          await ensureAdminUser();
          adminSeeded = true;
        }
        return conn;
      })
      .catch((err) => {
        dbConnectPromise = null;
        throw err;
      });
  }
  return dbConnectPromise;
}

if (require.main === module) {
  connectDB().catch((err) => console.error('MongoDB connection error:', err));
}

const clientDistPath = path.join(__dirname, '..', 'client', 'dist');
const clientIndexPath = path.join(clientDistPath, 'index.html');
const hasClientBuild = () => fs.existsSync(clientIndexPath);

if (hasClientBuild()) {
  app.use(express.static(clientDistPath, { index: false }));
}

app.get('/', (req, res) => {
  const acceptsHtml = (req.headers.accept || '').includes('text/html');
  if (acceptsHtml && hasClientBuild()) {
    return res.sendFile(clientIndexPath);
  }
  return res.send('Job Tracker API running');
});

app.get('/api/health', async (req, res, next) => {
  try {
    await connectDB();
    res.json({ status: 'ok', database: 'connected' });
  } catch (err) {
    next(err);
  }
});

app.use('/api', async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/admin', adminRoutes);

app.use((req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ error: 'API route not found' });
  }
  if (req.method === 'GET' && hasClientBuild()) {
    return res.sendFile(clientIndexPath);
  }
  return res.status(404).json({ error: 'Route not found' });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ error: 'Invalid resource identifier' });
  }

  const status = err.status || err.statusCode || 500;
  if (process.env.NODE_ENV !== 'production') {
    console.error(err);
  }
  return res.status(status).json({
    error: status >= 500 ? 'Internal server error' : err.message || 'Request failed',
  });
});

const PORT = process.env.PORT || 5001;
if (require.main === module) {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

module.exports = app;
