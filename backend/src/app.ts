import express, { Express } from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import sessionMiddleware from './config/session';
import passport from './config/passport';
import authRouter from './auth/routes';
import journalRouter from './modules/journal/routes';
import dreamsRouter from './modules/dreams/routes';
import anchorsRouter from './modules/dreams/anchorsRoutes';
import emotionalBeatsRouter from './modules/dreams/emotionalBeatsRoutes';
import symbolsRouter from './modules/dreams/symbolsRoutes';
import symbolAttachmentsRouter from './modules/dreams/symbolAttachmentsRoutes';
import associationsRouter from './modules/dreams/associationsRoutes';
import sourcesRouter from './modules/notes/sourcesRoutes';
import notesRouter from './modules/notes/notesRoutes';
import linksRouter from './modules/notes/linksRoutes';
import topicsRouter from './modules/notes/topicsRoutes';
import reviewRouter from './modules/notes/reviewRoutes';
import goalsRouter from './modules/goals/routes';
import workoutsRouter from './modules/workouts/routes';
import config from './config/default';

const defaultClientDistPath = path.resolve(__dirname, '../../client/dist');

export const createApp = (options: { clientDistPath?: string } = {}): Express => {
  const { clientDistPath = defaultClientDistPath } = options;
  const app = express();

  if (config.nodeEnv === 'production') {
    // Fly's edge proxy terminates TLS and forwards over plain HTTP internally, so without this
    // Express never sees the request as secure and express-session silently drops the session
    // cookie (cookie.secure: true in config/session.ts refuses to set it over an "insecure" connection).
    app.set('trust proxy', 1);
  }

  app.use(cors());
  app.use(express.json());
  app.use(sessionMiddleware);
  app.use(passport.initialize());
  app.use(passport.session());

  app.use('/api/auth', authRouter);
  app.use('/api/journal', journalRouter);
  app.use('/api/dreams', dreamsRouter);
  app.use('/api/anchors', anchorsRouter);
  app.use('/api/emotional-beats', emotionalBeatsRouter);
  app.use('/api/symbols', symbolsRouter);
  app.use('/api/symbol-attachments', symbolAttachmentsRouter);
  app.use('/api/associations', associationsRouter);
  app.use('/api/sources', sourcesRouter);
  app.use('/api/notes', notesRouter);
  app.use('/api/links', linksRouter);
  app.use('/api/topics', topicsRouter);
  app.use('/api/review', reviewRouter);
  app.use('/api/goals', goalsRouter);
  app.use('/api/workouts', workoutsRouter);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  if (fs.existsSync(clientDistPath)) {
    app.use(express.static(clientDistPath));
    app.get(/^\/(?!api\/).*/, (_req, res) => {
      res.sendFile(path.join(clientDistPath, 'index.html'));
    });
  }

  return app;
};
