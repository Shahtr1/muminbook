import express from 'express';
import cors from 'cors';
import { APP_ORIGIN } from './constants/env.js';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import { issueCsrfToken, protectAgainstCsrf } from './middleware/csrf.js';
import errorHandler from './middleware/errorHandler.js';
import { startTrashCleanup } from '@muminbook/explorer-server';
import { detachDeletedFiles } from '@muminbook/suhuf-server';
import { registerRoutes } from './app.routes.js';
import { composeAppRoutes } from './bootstrap/composeAppRoutes.js';
import { log } from './utils/log.js';

const app = express();

startTrashCleanup(log, detachDeletedFiles);

// Parse URL query strings into req.query, supporting nested objects and arrays.
app.set('query parser', 'extended');

// Trust Render's single proxy hop so rate limits use the forwarded client IP.
if (process.env.RENDER === 'true') {
  app.set('trust proxy', 1);
}

app.use(
  cors({
    origin: APP_ORIGIN,
    credentials: true,
  })
);

app.use(
  rateLimit({
    windowMs: 60_000,
    limit: 600,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Too many requests. Try again shortly.' },
  })
);

app.use(cookieParser());
app.get('/auth/csrf', issueCsrfToken);
app.use(protectAgainstCsrf);

app.use(express.json({ limit: '100kb' }));
const formParserOptions = {
  extended: true,
  limit: '100kb',
  parameterLimit: 100,
  depth: 8,
};
app.use(express.urlencoded(formParserOptions));

registerRoutes(app, composeAppRoutes());

app.use(errorHandler);

export default app;
