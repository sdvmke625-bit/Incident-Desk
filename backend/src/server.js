import 'dotenv/config';
import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';

const port = Number(process.env.PORT || 5000);
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 24)
  throw new Error('JWT_SECRET must contain at least 24 characters');
await connectDatabase(process.env.MONGODB_URI);
createApp().listen(port, () =>
  console.info(`IncidentDesk API listening on http://localhost:${port}`),
);
