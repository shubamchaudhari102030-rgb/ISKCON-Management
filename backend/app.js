import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';
import { apiGeneralLimiter } from './middleware/rateLimitMiddleware.js';
import adminRoutes from './routes/adminRoutes.js';
import authRoutes from './routes/authRoutes.js';
import departmentRoutes from './routes/departmentRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import portalRoutes from './routes/portalRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import suggestionRoutes from './routes/suggestionRoutes.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin(requestOrigin, callback) {
        // Allow requests with no Origin header (health checks, curl, server-to-server)
        if (!requestOrigin) {
          return callback(null, true);
        }
        const normalizedOrigin = requestOrigin.trim().replace(/\/+$/, '');
        if (env.allowedOrigins.includes(normalizedOrigin)) {
          return callback(null, true);
        }
        if (!env.isTest) {
          console.warn(
            `[CORS] Rejected origin "${normalizedOrigin}". Add it to CLIENT_URL or CORS_ORIGINS if expected.`
          );
        }
        return callback(null, false);
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  if (!env.isTest) {
    app.use(morgan('short'));
  }

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));
  app.use(cookieParser());
  app.use('/api', apiGeneralLimiter);

  app.get('/', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'iskcon-voice-backend',
      health: '/api/health',
    });
  });

  app.get('/api/health', (_req, res) => {
    const dbConnected = mongoose.connection.readyState === 1;
    res.status(dbConnected ? 200 : 503).json({
      status: dbConnected ? 'ok' : 'degraded',
      service: 'iskcon-voice-backend',
      database: dbConnected ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/departments', departmentRoutes);
  app.use('/api/portal', portalRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/suggestions', suggestionRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
