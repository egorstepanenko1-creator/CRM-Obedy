import morgan from 'morgan';
import { RequestHandler } from 'express';

// Morgan token to log request id
morgan.token('req-id', (req) => {
  // @ts-expect-error custom property
  return req.requestId || '-';
});

export const httpLogger = (): RequestHandler =>
  morgan(':method :url :status :res[content-length] - :response-time ms reqId=:req-id');

export const logError = (message: string, meta?: unknown): void => {
  // Avoid logging sensitive payloads; meta should be safe.
  // eslint-disable-next-line no-console
  console.error(message, meta);
};

export const logInfo = (message: string, meta?: unknown): void => {
  // eslint-disable-next-line no-console
  console.log(message, meta);
};

