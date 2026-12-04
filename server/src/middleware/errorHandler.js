export const notFound = (req, res, next) => {
  const error = new Error(`Route not found: ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
};

export const errorHandler = (error, req, res, next) => {
  const statusCode = error.statusCode || 500;

  console.error(error);

  return res.status(statusCode).json({
    success: false,
    message:
      statusCode >= 500 ? 'Internal server error' : error.message,
    ...(error.field && {
      errors: [
        {
          field: error.field,
          message: error.message,
        },
      ],
    }),
  });
};