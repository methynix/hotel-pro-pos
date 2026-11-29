import express, { Application, Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import compression from 'compression';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import env from './config/env';
import { errorHandler, asyncHandler } from './middleware/errorHandler';
import { csrfTokenGenerator, csrfTokenValidator } from './middleware/csrf';
import { authLimiter, inviteLimiter, generalLimiter } from './middleware/rateLimiter';
import { noCacheMiddleware } from './middleware/cacheControl';
import { sendSuccess, sendError } from './utils/response';

// Import routes
import v1Routes from './routes/v1';

const app: Application = express();

// Required behind a reverse proxy (Render/Railway/Heroku/Nginx) so
// req.secure and X-Forwarded-For are read correctly, and so
// express-rate-limit doesn't throw on the forwarded header.
app.set('trust proxy', 1);

// ============ Security Middleware ============
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      frameSrc: ["'none'"],
    },
  },
  hsts: { maxAge: 31536000, includeSubDomains: true, preload: true },
  noSniff: true,
  xssFilter: true,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}));

app.use(compression());

// Browsers send the origin without a trailing slash, so normalise before comparing.
const allowedOrigins = [env.CLIENT_URL, ...env.CORS_ORIGINS.split(','), 'http://localhost:5173']
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(cors({
  origin: allowedOrigins,
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization', 'x-csrf-token', 'Idempotency-Key'],
  exposedHeaders: ['x-csrf-token', 'Idempotent-Replayed'],
}));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());

// Cache control
app.use(noCacheMiddleware);

// ============ CSRF Protection ============
app.use(csrfTokenGenerator);

// ============ Routes ============

// Health check (no auth needed)
app.get('/health', asyncHandler(async (req: Request, res: Response) => {
  sendSuccess(res, 200, {
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
}));

// API Routes with rate limiting
app.use('/api/v1/auth/login', authLimiter);
app.use('/api/v1/auth/register', authLimiter);
// Invite tokens are guessable only in theory, but rate-limit the public endpoints anyway.
app.use('/api/v1/invitations/token', inviteLimiter);
app.use('/api/v1', generalLimiter);
app.use('/api/v1', csrfTokenValidator, v1Routes);

// ============ 404 Handler ============
app.use((req: Request, res: Response) => {
  sendError(res, 404, 'NOT_FOUND', 'Route not found');
});

// ============ Error Handler ============
app.use(errorHandler);

export default app;
