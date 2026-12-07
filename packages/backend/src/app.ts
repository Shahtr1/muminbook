import express from 'express';
import cors from 'cors';
import { APP_ORIGIN } from './constants/env.js';
import cookieParser from 'cookie-parser';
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
import windowRoute from './features/suhuf/window.route.js';
import readingRoutes from './features/reading/reading.route.js';
import surahRoutes from './features/reading/surah.route.js';
import juzRoutes from './features/reading/juz.route.js';

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  cors({
    origin: APP_ORIGIN,
    credentials: true,
  })
);

app.use(cookieParser());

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
app.use('/windows', authenticate(), windowRoute);
app.use('/suhuf', authenticate(), suhufRoutes);
app.use('/readings', authenticate(), readingRoutes);
app.use('/surahs', authenticate(), surahRoutes);
app.use('/juz', authenticate(), juzRoutes);

app.use(errorHandler);

export default app;
