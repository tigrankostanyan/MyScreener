"use strict";
const AppError = require("../utils/appError");

const handleJWTError = () => new AppError("Invalid token. Please log in.", 401, "INVALID_TOKEN");

const handleJWTExpiredError = () =>
  new AppError("Your token has expired. Please log in again.", 401, "TOKEN_EXPIRED");

const handleSequelizeValidationError = (err) => {
  const errors =
    err.errors
      ?.map((e) =>
        e.path === "phone"
          ? "Հեռախոսահամարը պետք է լինի 0xxxxxxxx կամ +374 xx xxxxxx"
          : e.message,
      )
      .join(". ") || err.message;
  return new AppError(`Validation error: ${errors}`, 400, "VALIDATION_ERROR");
};

const handleSequelizeUniqueConstraintError = (err) => {
  const field = err.errors?.[0]?.path || "field";
  return new AppError(
    `${field} already exists. Please use a different value.`,
    400,
    "UNIQUE_CONSTRAINT",
  );
};

const handleSequelizeForeignKeyConstraintError = () =>
  new AppError(
    "Related record is missing or still referenced. Please check your data.",
    400,
    "FOREIGN_KEY_ERROR",
  );

function normalizeProductionError(err) {
  let error = {
    ...err,
    name: err.name,
    message: err.message,
    code: err.code,
    statusCode: err.statusCode,
    status: err.status,
    isOperational: err.isOperational,
    errors: err.errors,
  };
  if (error.name === "SequelizeUniqueConstraintError") {
    error = handleSequelizeUniqueConstraintError(error);
  } else if (error.name === "SequelizeValidationError") {
    error = handleSequelizeValidationError(error);
  } else if (error.name === "SequelizeForeignKeyConstraintError") {
    error = handleSequelizeForeignKeyConstraintError(error);
  } else if (error.name === "JsonWebTokenError") {
    error = handleJWTError();
  } else if (error.name === "TokenExpiredError") {
    error = handleJWTExpiredError();
  }
  return error;
}

function sendErrorDev(err, res) {
  return res.status(err.statusCode).json({
    status: err.status,
    code: err.code || "INTERNAL_ERROR",
    error: err,
    message: err.message,
    stack: err.stack,
  });
}

function sendErrorProd(err, res) {
  if (err.isOperational) {
    return res.status(err.statusCode).json({
      status: err.status,
      code: err.code || "ERROR",
      message: err.message,
    });
  }
  console.error("[ERROR]", err);
  return res.status(500).json({
    status: "error",
    code: "INTERNAL_SERVER_ERROR",
    message: "Something went wrong!",
  });
}

// Global JSON error handler (defaults to production mode).
module.exports = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || "error";
  if (process.env.NODE_ENV === "development") {
    return sendErrorDev(err, res);
  }
  return sendErrorProd(normalizeProductionError(err), res);
};
