// Exportable Express application for testing & server start isolation
import dotenv from 'dotenv';
import fs from 'fs';
import express, { Express } from 'express';
import cors from 'cors';
import morgan from 'morgan';
import signale from 'signale';

import * as middlewares from './middlewares/common';
import { Logger } from './types/express';
import quests from './routes/quests';
import channels from './routes/channels';
import users from './routes/users';

dotenv.config({
  path: `../.env${process.env.NODE_ENV ? '.' + process.env.NODE_ENV : ''}`,
});

const isTest = process.env.NODE_ENV === 'test';

// Silence signale globally when running tests
if (isTest) {
  signale.disable();
}

const logger = isTest
  ? { info: () => { }, error: () => { }, debug: () => { }, warn: () => { } }
  : signale.scope('dev');

const port = process.env.API_PORT || 5000;
const hostname = process.env.HOSTNAME || 'localhost';
const datapath = process.env.DATA_PATH || './data';

if (!fs.existsSync(datapath)) fs.mkdirSync(datapath, { recursive: true });
if (!fs.existsSync(`${datapath}/quests`)) fs.mkdirSync(`${datapath}/quests`);

const app: Express = express();

app.use(morgan('dev'));


// Allow all origins (internal network assumption). Consider tightening later.
app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.urlencoded({ extended: false }));
app.use(express.json());

app.use((req, res, next) => {
  req.logger = logger as Logger;
  next();
});

app.get('/', middlewares.noIndexHandler);
app.use('/quests', quests);
app.use('/channels', channels);
app.use('/users', users);
app.use(middlewares.errorHandler);

// Start server only when run directly
if (require.main === module) {
  app.listen(port, () =>
    logger.info(
      `npc-quests-internal-api listening on http://${hostname}:${port}/`
    )
  );
}

export { app };

declare global {
  namespace Express {
    interface Request {
      logger?: import('./types/express').Logger;
    }
  }
}
