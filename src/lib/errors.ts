/** Uniform result shape returned by every server action. */
export type ActionResult<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

/** Thrown inside actions; caught by `withAction` and mapped to an ActionResult. */
export class ActionError extends Error {
  fieldErrors?: Record<string, string[]>;
  status: number;

  constructor(
    message: string,
    options?: { fieldErrors?: Record<string, string[]>; status?: number },
  ) {
    super(message);
    this.name = "ActionError";
    this.fieldErrors = options?.fieldErrors;
    this.status = options?.status ?? 400;
  }
}

export class UnauthorizedError extends ActionError {
  constructor(message = "You must be signed in") {
    super(message, { status: 401 });
    this.name = "UnauthorizedError";
  }
}

export class ForbiddenError extends ActionError {
  constructor(message = "You do not have permission to perform this action") {
    super(message, { status: 403 });
    this.name = "ForbiddenError";
  }
}

export class NotFoundError extends ActionError {
  constructor(message = "Record not found") {
    super(message, { status: 404 });
    this.name = "NotFoundError";
  }
}

/**
 * Thrown by client hook `unwrap()` helpers so `fieldErrors` survive the throw —
 * required by flows that carry structured payloads (e.g. the approval gate).
 */
export class ActionFailure extends Error {
  fieldErrors?: Record<string, string[]>;

  constructor(message: string, fieldErrors?: Record<string, string[]>) {
    super(message);
    this.name = "ActionFailure";
    this.fieldErrors = fieldErrors;
  }
}

export function ok<T>(data: T): ActionResult<T> {
  return { ok: true, data };
}

export function fail(
  error: string,
  fieldErrors?: Record<string, string[]>,
): ActionResult<never> {
  return { ok: false, error, fieldErrors };
}
