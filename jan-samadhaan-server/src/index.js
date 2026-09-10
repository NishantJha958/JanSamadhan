const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');
const morgan = require('morgan');

// Load .env from the server root
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = express();

// Request logger
app.use(morgan('dev'));

// CORS configuration - dynamic origin reflection for credentials support
app.use(cors({
  origin: function (origin, callback) {
    callback(null, true);
  },
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve uploaded files
const uploadsDir = path.join(__dirname, '../uploads');
app.use('/uploads', express.static(uploadsDir));

// Routes
app.use('/api/citizen', require('./routes/auth.routes'));
app.use('/api/citizen', require('./routes/govtid.routes'));
app.use('/api/official', require('./routes/official.routes'));
app.use('/api', require('./routes/complaint.routes'));
app.use('/api', require('./routes/analytics.routes'));
app.use('/api', require('./routes/translate.routes'));

// System diagnostic state
let databaseMode = 'Connecting';
let memoryServerInstance = null;

// Health & diagnostics endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    version: 'v2.0.0-PROD',
    platform: 'Bharat E-Grievance System (Jan Samadhaan)',
    database: {
      connected: mongoose.connection.readyState === 1,
      mode: databaseMode,
      host: mongoose.connection.host || 'localhost',
    },
    services: {
      gemini_ai: Boolean(process.env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY.includes('AIzaSyALINeVUdTjDL1pvN80dIfke2dJbVjVylM')),
      ai_fallback_nlp: 'Active (Bilingual English/Hindi)',
      email_smtp: Boolean(process.env.SENDER_EMAIL && process.env.SENDER_PASSWORD),
      resend_api: Boolean(process.env.RESEND_API_KEY),
    },
    uptime_seconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Database connection with automatic embedded failover
async function connectDatabase() {
  const primaryUri = process.env.MONGODB_URI;

  if (primaryUri) {
    try {
      console.log('📡 Attempting connection to primary MongoDB...');
      await mongoose.connect(primaryUri, {
        serverSelectionTimeoutMS: 4000,
        connectTimeoutMS: 4000,
      });
      databaseMode = 'MongoDB Atlas / External Cluster';
      console.log('✅ Primary MongoDB Connected successfully!');
      return;
    } catch (err) {
      console.warn('⚠️  Primary MongoDB connection failed:', err.message);
      console.log('🔄 Initiating zero-config Embedded Database Failover (MongoMemoryServer)...');
    }
  }

  // Fallback: MongoMemoryServer
  try {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServerInstance = await MongoMemoryServer.create();
    const memUri = memoryServerInstance.getUri();
    await mongoose.connect(memUri);
    databaseMode = 'Embedded In-Memory (Zero-Config Hackathon/Demo Mode)';
    console.log(`✅ Embedded MongoMemoryServer connected at: ${memUri}`);
  } catch (memErr) {
    console.error('❌ Failed to start embedded MongoDB:', memErr.message);
    process.exit(1);
  }
}

// Start Server
const PORT = process.env.PORT || 5000;

connectDatabase().then(async () => {
  // Seed database
  const seedDatabase = require('./seed/seedData');
  await seedDatabase();

  const server = app.listen(PORT, () => {
    console.log('='.repeat(65));
    console.log('🇮🇳  BHARAT E-GRIEVANCE SYSTEM (JAN SAMADHAAN) — PRODUCTION');
    console.log(`🚀  Backend API Server: http://localhost:${PORT}`);
    console.log(`💾  Database Mode:      ${databaseMode}`);
    console.log(`🤖  AI Triaging:        Gemini AI + High-Precision Local NLP`);
    console.log(`📧  Notification Hub:   Multi-transport (SMTP / Resend / Demo Mock)`);
    console.log('='.repeat(65));
  });

  // Graceful shutdown
  const shutdown = async () => {
    console.log('\n🛑 Gracefully shutting down Jan Samadhaan server...');
    server.close(async () => {
      await mongoose.disconnect();
      if (memoryServerInstance) {
        await memoryServerInstance.stop();
      }
      console.log('👋 Server shutdown complete.');
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}).catch(err => {
  console.error('Fatal initialization error:', err);
  process.exit(1);
});

module.exports = app;
