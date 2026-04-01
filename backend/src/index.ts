import './config'; // validate env vars early
import express from 'express';
import session from 'express-session';
import cors from 'cors';
import helmet from 'helmet';
import pino from 'pino';
import pinoHttp from 'pino-http';
import ConnectSQLite3 from 'connect-sqlite3';
import { config } from './config';
import { getDb } from './db/client';
import routes from './routes';
import { errorHandler } from './middleware/errorHandler';

export const logger = pino({ level: config.NODE_ENV === 'production' ? 'info' : 'debug' });

const SQLiteStore = ConnectSQLite3(session);

const app = express();
app.set('trust proxy', 1);

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({
  origin: config.FRONTEND_URL,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
}));
app.use(express.json());
app.use(pinoHttp({ logger }));

app.use(
  session({
    store: new (SQLiteStore as unknown as new (options: object) => session.Store)({
      db: 'sessions.db',
      dir: config.DATABASE_PATH.replace(/[^/]+$/, ''),
    }),
    secret: config.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: config.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    },
  })
);

// Initialize DB on startup
getDb();

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/', routes);
app.use(errorHandler);

app.listen(config.PORT, () => {
  logger.info(`InboxClean backend running on port ${config.PORT}`);
});
