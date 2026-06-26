import { Request } from 'express';

// Signale logger shape (minimal, pour éviter de dépendre du type Signale directement)
export interface Logger {
  error: (...args: unknown[]) => void;
  debug: (...args: unknown[]) => void;
  info: (...args: unknown[]) => void;
  warn: (...args: unknown[]) => void;
}

export type RequestWithLogger = Request & { logger?: Logger };
