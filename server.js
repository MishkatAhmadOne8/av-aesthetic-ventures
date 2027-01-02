const path = require('path');
const express = require('express');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const compression = require('compression');

const env = require('./src/config/env');
const { getDb } = require('./src/database/db');
const { seedDatabase } = require('./src/database/seed');
const { SQLiteSessionStore } = require('./src/middleware/sessionStore');
const { ensureCsrfToken, attachUser } = require('./src/middleware/auth');
const apiRoutes = require('./src/routes/apiRoutes');
const pageRoutes = require('./src/routes/pageRoutes');

// Initialize SQLite schema & seed data on boot
seedDatabase({ force: false });

const app = express();

// Required behind Render / reverse proxies for secure cookies & rate-limit IP
app.set('trust proxy', 1);

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://www.googletagmanager.com"],
      scriptSrcAttr: ["'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "https://www.google-analytics.com"]
    }
  }
}));

app.use(compression());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());

app.use(session({
  name: 'av.sid',
  secret: env.SESSION_SECRET,
  store: new SQLiteSessionStore({ ttl: 86400 * 7 }),
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000
  }
}));

app.use(ensureCsrfToken);
app.use(attachUser);

// Health-check endpoint for Render
app.get('/health', (_req, res) => {
  try {
    const db = getDb();
    db.prepare('SELECT 1').get();
    res.json({ status: 'ok', service: 'AV — Aesthetic Ventures', uptime: Math.round(process.uptime()) });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// Static assets & persistent uploads
app.use('/assets', express.static(path.join(env.ROOT_DIR, 'public', 'assets'), { maxAge: '7d' }));
app.use('/uploads', express.static(env.UPLOAD_DIR, { maxAge: '7d' }));
app.use(express.static(path.join(env.ROOT_DIR, 'public'), { index: false }));

// API & Server-rendered SEO pages
app.use('/api', apiRoutes);
app.use('/', pageRoutes);

// Global error handler
app.use((err, req, res, _next) => {
  console.error('[AV Error]', err);
  if (req.originalUrl.startsWith('/api/')) {
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
  res.status(500).send('<h1>500 Server Error</h1><p>Something went wrong. Please try again later.</p>');
});

app.listen(env.PORT, env.HOST, () => {
  console.log(`AV — Aesthetic Ventures running on http://${env.HOST}:${env.PORT} (${env.NODE_ENV})`);
});

module.exports = app;
