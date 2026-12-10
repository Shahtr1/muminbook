import express from 'express';
import cors from 'cors';
import { APP_ORIGIN } from './constants/env.js';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import { issueCsrfToken, protectAgainstCsrf } from './middleware/csrf.js';
import errorHandler from './middleware/errorHandler.js';
import { OK } from './constants/http.js';
import authRoutes from './features/auth/auth.route.js';
import userRoutes from './features/account/user.route.js';
import adminRoutes from './features/admin/admin.route.js';
import authenticate from './middleware/authenticate.js';
import familyTreeRoutes from './features/family-tree/family-tree.route.js';
import resourceRoutes from './features/explorer/resource.route.js';
import './features/explorer/trashCleanupJob.js';
import suhufRoutes from './features/suhuf/suhuf.route.js';
import SuhufModel from './features/suhuf/suhuf.model.js';
import WindowType from './features/suhuf/windowType.js';
import { createWindowRouter } from './features/windows/window.route.js';
import type { WindowContentHandlers } from './features/windows/delete-window.service.js';
import readingRoutes from './features/reading/reading.route.js';
import surahRoutes from './features/reading/surah.route.js';
import juzRoutes from './features/reading/juz.route.js';

const app = express();
app.set('query parser', 'extended');
if (process.env.RENDER === 'true') {
  app.set('trust proxy', 1);
}

const windowContentHandlers: WindowContentHandlers = new Map([
  [
    WindowType.Suhuf,
    (id, userId) => SuhufModel.deleteOne({ _id: id, userId }).exec(),
  ],
]);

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
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (_req, res) => {
  res.status(OK).json({ status: 'healthy' });
});

app.use('/auth', authRoutes);

// admin routes
app.use('/admin', authenticate(true), adminRoutes);

// user routes
app.use('/user', authenticate(), userRoutes);
app.use('/family-tree', authenticate(), familyTreeRoutes);
app.use('/resources', authenticate(), resourceRoutes);
app.use('/windows', authenticate(), createWindowRouter(windowContentHandlers));
app.use('/suhuf', authenticate(), suhufRoutes);
app.use('/readings', authenticate(), readingRoutes);
app.use('/surahs', authenticate(), surahRoutes);
app.use('/juz', authenticate(), juzRoutes);

app.use(errorHandler);

export default app;
