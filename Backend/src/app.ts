// app.ts
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import mainRouter from './routes/index.routes';
import { errorHandler, notFound } from './middleware/error.middleware';
import { env } from './config/env.config';

const app = express();

// Basic security
app.use(helmet());

// Gzip responses (product lists are several times smaller over the wire)
app.use(compression());

// CORS: allow every origin listed in CLIENT_URL / CORS_ORIGIN (comma-separated),
// plus the www and non-www variant of each, so both site addresses work.
const allowedOrigins = new Set<string>();
[env.CLIENT_URL, process.env.CORS_ORIGIN, 'http://localhost:5173']
  .filter(Boolean)
  .flatMap((value) => String(value).split(','))
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean)
  .forEach((origin) => {
    allowedOrigins.add(origin);
    const match = origin.match(/^(https?:\/\/)(www\.)?(.+)$/);
    if (match) allowedOrigins.add(match[2] ? `${match[1]}${match[3]}` : `${match[1]}www.${match[3]}`);
  });

app.use(cors({
  origin: (origin, callback) => {
    // Requests without an Origin header (same-origin, curl, server-to-server) are allowed.
    if (!origin || allowedOrigins.has(origin.replace(/\/+$/, ''))) return callback(null, true);
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Server is running',
    timestamp: new Date().toISOString()
  });
});

// Routes
app.use('/api', mainRouter);

// Error handling middleware (must be last)
app.use(notFound);
app.use(errorHandler);

export default app;
