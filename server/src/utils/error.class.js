export class AppError extends Error {
  constructor(
    httpCode,
    message,
    isOperational,
    publicMessage,
    additional,
    trace
  ) {
    super(message);
    this.httpCode = httpCode || false;
    this.isOperational = isOperational || false;
    this.publicMessage = publicMessage || "ops somthing went wrong";
    this.additional = additional || ``;
    this.trace = trace || "";
  }
  appendTrace(trace) {
    this.trace = trace;
  }
  logError() {
    return this;
  }
}

/**
 * Build an AppError carrying an optional stable machine-readable `code`.
 * The error middleware echoes the code next to the public message so clients
 * can react without matching human-readable text.
 */
export function codedAppError(httpCode, code, message, publicMessage) {
  const error = new AppError(httpCode, message, true, publicMessage);
  if (code) error.code = code;
  return error;
}
