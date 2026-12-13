import { KitHttpError } from "http-error-kit";

interface IRestifyError extends Error {
  statusCode: number;
  body?: { code?: unknown };
}

/**
 * Whether a value is an `Error` with a 4xx numeric `statusCode`: the errors
 * Restify's default handler answers with their own status.
 *
 * @param {unknown} error - The thrown value.
 * @returns {boolean} `true` for a client error.
 */
export const isRestifyClientError = (error: unknown): error is IRestifyError =>
  error instanceof Error &&
  typeof (error as Partial<IRestifyError>).statusCode === "number" &&
  Number.isInteger((error as IRestifyError).statusCode) &&
  (error as IRestifyError).statusCode >= 400 &&
  (error as IRestifyError).statusCode <= 499;

/**
 * Turns Restify's own 4xx errors (restify-errors, recognised by their
 * `body.code`, such as `ResourceNotFound` or `InvalidContent`) into kit errors
 * that keep their status and message. Other values are returned unchanged.
 *
 * @param {unknown} error - The thrown value.
 * @returns {unknown} A `KitHttpError`, or the value it was given.
 */
export const toRestifyClientError = (error: unknown): unknown =>
  isRestifyClientError(error) && typeof error.body?.code === "string"
    ? new KitHttpError(error.statusCode, error.message)
    : error;
