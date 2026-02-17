const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const config = require('./config');
const logger = require('./services/logger');
const { globalLimiter } = require('./middleware/rateLimiter');
const { errorHandler, notFound } = require('./middleware/errorHandler');

// Routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const inspectionRoutes = require('./routes/inspections');
const notificationRoutes = require('./routes/notifications');
const complianceRoutes = require('./routes/compliance');

const app = express();

// ========== Security Middleware ==========

// Helmet for security headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'blob:'],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: false,
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
}));

// CORS
app.use(cors({
  origin: config.security.corsOrigins,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID'],
  exposedHeaders: ['X-Request-ID', 'RateLimit-Limit', 'RateLimit-Remaining', 'RateLimit-Reset'],
  credentials: true,
  maxAge: 600,
}));

// Global rate limiter
app.use(globalLimiter);

// Body parsing
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// ========== Request Logging ==========

app.use((req, res, next) => {
  const start = Date.now();
  const requestId = req.headers['x-request-id'] || require('uuid').v4();
  req.requestId = requestId;
  res.setHeader('X-Request-ID', requestId);

  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.info('HTTP Request', {
      requestId,
      method: req.method,
      path: req.originalUrl,
      status: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip,
      userId: req.userId,
    });
  });

  next();
});

// ========== Ensure Directories ==========

const ensureDirs = [config.upload.dir, path.resolve(__dirname, 'data'), path.resolve(__dirname, 'logs')];
for (const dir of ensureDirs) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// ========== Health Check ==========

app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    version: require('./package.json').version,
    environment: config.env,
    timestamp: new Date().toISOString(),
  });
});

// ========== API Routes ==========

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/inspections', inspectionRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/compliance', complianceRoutes);

// ========== Static Files (uploads) ==========

app.use('/uploads', express.static(config.upload.dir));

// ========== Error Handling ==========

app.use(notFound);
app.use(errorHandler);

// ========== Database Setup & Server Start ==========

async function start() {
  try {
    const db = require('./config/database');
    const knexfile = require('./config/knexfile');
    const environment = config.env || 'development';
    const knexConfig = knexfile[environment] || knexfile.development;

    // Run migrations
    logger.info('Running database migrations...');
    await db.migrate.latest({
      directory: path.resolve(__dirname, 'migrations'),
    });
    logger.info('Database migrations complete');

    // Verify email transport
    const emailService = require('./services/email');
    await emailService.verifyConnection().catch(() => {
      logger.warn('Email service not available - notifications will be logged only');
    });

    // Start server
    const server = app.listen(config.port, () => {
      logger.info(`Server started on port ${config.port}`, {
        environment: config.env,
        dbClient: knexConfig.client,
        corsOrigins: config.security.corsOrigins,
      });
      console.log(`\n  USPS Vehicle Inspection API`);
      console.log(`  Environment: ${config.env}`);
      console.log(`  Port: ${config.port}`);
      console.log(`  Database: ${knexConfig.client}`);
      console.log(`  API: http://localhost:${config.port}/api`);
      console.log(`  Health: http://localhost:${config.port}/api/health\n`);
    });

    // Graceful shutdown
    const shutdown = async (signal) => {
      logger.info(`${signal} received, shutting down gracefully...`);
      server.close(async () => {
        await db.destroy();
        logger.info('Server shut down');
        process.exit(0);
      });

      setTimeout(() => {
        logger.error('Forced shutdown after timeout');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

  } catch (err) {
    logger.error('Failed to start server', { error: err.message, stack: err.stack });
    process.exit(1);
  }
}

// Start if run directly
if (require.main === module) {
  start();
}

module.exports = { app, start };
