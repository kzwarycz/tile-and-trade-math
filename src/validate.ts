/**
 * Input validation at the API boundary. Every exported function in this
 * package funnels its arguments through these checks, because callers are
 * usually form fields or JSON from an untrusted client.
 */

export class InvalidInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidInputError";
  }
}

/** Finite number, strictly greater than zero. */
export function positive(name: string, value: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new InvalidInputError(`${name} must be a finite number, got ${value}`);
  }
  if (value <= 0) {
    throw new InvalidInputError(`${name} must be greater than 0, got ${value}`);
  }
  return value;
}

/** Finite number, zero or greater. */
export function nonNegative(name: string, value: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new InvalidInputError(`${name} must be a finite number, got ${value}`);
  }
  if (value < 0) {
    throw new InvalidInputError(`${name} must be 0 or greater, got ${value}`);
  }
  return value;
}

/** Finite number inside [min, max] inclusive. */
export function inRange(name: string, value: number, min: number, max: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new InvalidInputError(`${name} must be a finite number, got ${value}`);
  }
  if (value < min || value > max) {
    throw new InvalidInputError(`${name} must be between ${min} and ${max}, got ${value}`);
  }
  return value;
}

/** Value must be a key of the given lookup table. */
export function oneOf<T extends object>(name: string, value: string, table: T): keyof T {
  if (!Object.prototype.hasOwnProperty.call(table, value)) {
    throw new InvalidInputError(
      `${name} must be one of ${Object.keys(table).join(", ")}, got ${String(value)}`,
    );
  }
  return value as keyof T;
}
