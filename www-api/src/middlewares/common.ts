import { Request, Response, NextFunction } from 'express';
import { ErrorResponse } from 'npc-quests-shared-types';
import { RequestWithLogger } from '../types/express';

// Middleware to return 403 for crowdsec actions when scanning the service
export const noIndexHandler = (req: Request, res: Response): void => {
  res.status(403).send('Forbidden: no index');
};

// Middleware to handle 404 errors
export const notFoundHandler = (req: Request, res: Response): void => {
  const body: ErrorResponse = { error: 'Not found' };
  res.status(404).json(body);
};

// Middleware to handle server errors.
// Domain errors (ValidationError, NotFoundError) carry a `statusCode`; we honor it
// and surface their message. Anything else is treated as an unexpected 500.
// All error bodies use the shared ErrorResponse shape ({ error }).
export const errorHandler = (
  err: Error & { statusCode?: number },
  req: RequestWithLogger,
  res: Response,
  // `next` is required so Express recognizes this as an error-handling middleware (4 args).
  next: NextFunction
): void => {
  if (req.logger) {
    req.logger.error(err);
    req.logger.debug(err.stack);
  }
  const status = typeof err.statusCode === 'number' ? err.statusCode : 500;
  const body: ErrorResponse = { error: status >= 500 ? 'Something broke!' : err.message };
  res.status(status).json(body);
};
