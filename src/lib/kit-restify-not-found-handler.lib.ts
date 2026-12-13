import type { Request, Response } from "restify";
import { NotFoundError, serializeKitError } from "http-error-kit";
import { sendSerializedError } from "../utils";

/**
 * Whether the error is Restify's own "no route matched" error.
 *
 * @param {unknown} error - The error of the `NotFound` event.
 * @returns {boolean} `true` for `ResourceNotFoundError`.
 */
const isRouteNotFound = (error: unknown): boolean =>
  error instanceof Error && error.name === "ResourceNotFoundError";

/**
 * Returns a listener for Restify's `NotFound` event that answers requests no
 * route matched with a kit `NotFoundError`, so they get the same format as
 * every other error (Problem Details when it's on, with the path as
 * `instance`) instead of Restify's `ResourceNotFound` body.
 *
 * Restify also fires `NotFound` for any error named `NotFoundError`, such as
 * the kit's own; those are left to the `restifyError` listener.
 *
 * @returns {Function} Restify listener `(req, res, error, callback) => void`.
 *
 * @example
 * ```typescript
 * server.on("NotFound", KitRestifyNotFoundHandler());
 * ```
 */
export function KitRestifyNotFoundHandler(): (
  req: Request,
  res: Response,
  error: unknown,
  callback: () => void,
) => void {
  return (
    req: Request,
    res: Response,
    error: unknown,
    callback: () => void,
  ): void => {
    if (!isRouteNotFound(error)) {
      callback();
      return;
    }
    sendSerializedError(
      res,
      serializeKitError(
        new NotFoundError(undefined, undefined, req.getPath()),
        {
          handleUnknownErrors: true,
        },
      ),
    );
    callback();
  };
}
