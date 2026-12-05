import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { env } from './config/env.js';
import { JSON_BODY_LIMIT } from './config/constants.js';
import routes from './routes/index.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: env.FRONTEND_ORIGIN }));
app.use(express.json({ limit: JSON_BODY_LIMIT }));
app.use('/api', routes);
app.use(notFound);
app.use(errorHandler);

export default app;