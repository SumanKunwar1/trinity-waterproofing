// middleware/error.middleware.ts
import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/error.utils';

// Not Found middleware
export const notFound = (req: Request, res: Response, next: NextFunction) => {
  const error = new Error(`Not Found - ${req.originalUrl}`);
  res.status(404);
  next(error);
};

// Error Handler middleware
export const errorHandler = (
  err: Error, 
  req: Request, 
  res: Response, 
  next: NextFunction
): void => {
  // Upload problems (file too large, wrong file type) are the client's to fix.
  if (err.name === 'MulterError' || err.message === 'Error: Images and videos only!') {
    const tooLarge = (err as Error & { code?: string }).code === 'LIMIT_FILE_SIZE';
    res.status(400).json({
      status: 'error',
      message: tooLarge ? 'A file is too large. Images and videos must be under 10 MB each.' : err.message,
    });
    return;
  }

  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      status: 'error',
      message: err.message,
      code: err.code,
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    });
  } else {
    res.status(statusCode).json({
      status: 'error',
      message: err.message,
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    });
  }
};