import 'dotenv/config';
import { app } from './app';
import { env } from './config/env';
import { logError, logInfo } from './config/logger';

const server = app.listen(env.PORT, () => {
  logInfo(`API server started on port ${env.PORT}`, {
    env: env.NODE_ENV,
    version: env.APP_VERSION,
  });
});

process.on('uncaughtException', (err) => {
  logError('Uncaught exception', err);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  logError('Unhandled rejection', reason);
  process.exit(1);
});

process.on('SIGTERM', () => {
  logInfo('Received SIGTERM, shutting down gracefully');
  server.close(() => {
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logInfo('Received SIGINT, shutting down gracefully');
  server.close(() => {
    process.exit(0);
  });
});

