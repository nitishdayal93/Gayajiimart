export const notFound = (req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`);
  res.status(404);
  next(error);
};

export const errorHandler = (err, req, res, next) => {
  let statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  let message = err.message;

  // Sanitize message in production to prevent leaking sensitive DB paths or connection strings
  if (process.env.NODE_ENV === 'production') {
    if (message && (message.includes('Mongo') || message.includes('E11000') || err.name === 'MongoError' || err.name === 'CastError')) {
      message = 'A database error occurred.';
      statusCode = 500;
    }
  }

  res.status(statusCode).json({
    success: false,
    message,
    stack: process.env.NODE_ENV === 'production' ? null : err.stack
  });
};
