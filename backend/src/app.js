import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { apiRouter } from './routes.js';
import { errorHandler } from './middleware/errorHandler.js';
import { conflict, notFound } from './utils/errors.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
  app.use(express.json({ limit: '1mb' }));
  app.use('/api', apiRouter);
  app.use((req, res, next) => next(notFound('API route not found')));
  app.use((err, req, res, next) => {
    if (err?.code === 11000)
      return next(conflict('A record with this value already exists', 'DUPLICATE_RECORD'));
    return errorHandler(err, req, res, next);
  });
  return app;
}
