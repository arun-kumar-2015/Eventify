const notFound = (req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let errors = err.errors || undefined;

  // Mongoose Validation Error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    const fieldErrors = {};
    Object.values(err.errors).forEach((e) => {
      fieldErrors[e.path] = e.message;
    });
    message = Object.values(fieldErrors)[0] || 'Validation error';
    errors = fieldErrors;
  }

  // Mongoose Invalid ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  // Mongoose Duplicate Key
  if (err.code === 11000) {
    statusCode = 409;
    const keys = Object.keys(err.keyPattern || {});
    if (keys.includes('eventId') && keys.includes('participantEmail')) {
      message = 'You have already registered for this event with this email address.';
    } else if (keys.includes('email')) {
      message = 'An account with this email address already exists.';
    } else if (keys.includes('slug')) {
      message = 'An event with this URL slug already exists.';
    } else {
      message = `Duplicate value for ${keys.join(', ')}`;
    }
  }

  // Multer Errors
  if (err.name === 'MulterError') {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Uploaded file size cannot exceed 5MB.';
    } else {
      message = err.message;
    }
  }

  // JWT Errors
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Invalid or expired authentication token. Please log in again.';
  }

  if (process.env.NODE_ENV !== 'test' && statusCode >= 500) {
    console.error('Unhandled Error:', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
  });
};

module.exports = { notFound, errorHandler };
