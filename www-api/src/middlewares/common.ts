import { Request, Response, NextFunction } from 'express';

// Middleware to return 403 for crowdsec actions when scanning the service
export const noIndexHandler = (req: Request, res: Response): void => {
  res.status(403).send('Forbidden: no index');
};

// Middleware to handle 404 errors
export const notFoundHandler = (req: Request, res: Response): void => {
  res.status(404).send('Not found');
};

// Middleware to handle server errors
export const errorHandler = (
  err: Error,
  req: Request & { logger?: any },
  res: Response,
  next: NextFunction
): void => {
  if (req.logger) {
    req.logger.error(err);
    req.logger.debug(err.stack);
  }
  res.status(500).send('Something broke!');
};
