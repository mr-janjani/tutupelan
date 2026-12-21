export class DatabaseError extends Error {
  constructor(message, { code = 'database-error', cause } = {}) {
    super(message);
    this.name = 'DatabaseError';
    this.code = code;
    if (cause !== undefined) {
      this.cause = cause;
    }
  }
}

export function normalizeDatabaseError(error, operation) {
  if (error instanceof DatabaseError) {
    return error;
  }

  if (error?.name === 'QuotaExceededError') {
    return new DatabaseError(`Unable to ${operation}: browser storage quota has been exceeded.`, {
      code: 'quota-exceeded',
      cause: error,
    });
  }

  if (error?.name === 'AbortError') {
    return new DatabaseError(`Unable to ${operation}: the database transaction was aborted.`, {
      code: 'transaction-aborted',
      cause: error,
    });
  }

  const reason = error instanceof Error ? error.message : 'Unexpected IndexedDB error.';
  return new DatabaseError(`Unable to ${operation}: ${reason}`, {
    cause: error,
  });
}
