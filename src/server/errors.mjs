export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function assert(condition, message, status = 400) {
  if (!condition) throw new HttpError(status, message);
}

export function errorResponse(error) {
  let status = error.status || 500;
  let message = status < 500 ? error.message : 'Internal server error';
  if (error.code === 'ER_DUP_ENTRY') {
    status = 409;
    message = 'A record with this unique value already exists';
  } else if (['ER_NO_REFERENCED_ROW_2', 'ER_ROW_IS_REFERENCED_2'].includes(error.code)) {
    status = 409;
    message = 'Related record is missing or still in use';
  } else if (['ER_DATA_TOO_LONG', 'ER_BAD_NULL_ERROR', 'ER_TRUNCATED_WRONG_VALUE'].includes(error.code)) {
    status = 400;
    message = 'Input exceeds a database field limit or contains an invalid value';
  } else if (['ECONNREFUSED', 'ENOTFOUND', 'ETIMEDOUT', 'DB_NOT_CONFIGURED'].includes(error.code)) {
    status = 503;
    message = 'Database unavailable. Check the server database configuration.';
  }
  if (status >= 500) console.error('[api]', error.code || error.name);
  return Response.json({ error: message, status }, { status });
}
