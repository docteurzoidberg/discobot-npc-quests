import { Request, Response, NextFunction } from 'express';
import { RequestWithLogger } from '../types/express';

// Middleware to return 403 for crowdsec actions when scanning the service
export const noIndexHandler = (req: Request, res: Response): void => {
  res.status(403).send('Forbidden: no index');
};

// Middleware to handle 404 errors
export const notFoundHandler = (req: Request, res: Response): void => {
  res.status(404).send('Not found');
};

// Middleware to handle server errors.
// Domain errors (ValidationError, NotFoundError) carry a `statusCode`; we honor it
// and surface their message. Anything else is treated as an unexpected 500.
export const errorHandler = (
  err: Error & { statusCode?: number },
  req: RequestWithLogger,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction
): void => {
  if (req.logger) {
    req.logger.error(err);
    req.logger.debug(err.stack);
  }
  const status = typeof err.statusCode === 'number' ? err.statusCode : 500;
  if (status >= 500) {
    res.status(status).send('Something broke!');
  } else {
    res.status(status).send(err.message);
  }
};
