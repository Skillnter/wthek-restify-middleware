import type { Request, Response } from "restify";
import { serializeKitError } from "http-error-kit";
import type { IKitRestifyMiddlewareOptions } from "../interfaces";
import {
  isRestifyClientError,
  logError,
  sendMaskedRestifyError,
  sendSerializedError,
  toRestifyClientError,
} from "../utils";

/**
 * Returns a `restifyError` listener for `http-error-kit`. Kit errors are sent
 * with their status, headers, content type and body (Problem Details when
 * `KitHttpErrorConfig.useProblemDetails()` is on). Errors from either build of
 * the kit (ES module or CommonJS) are recognised.
 *
 * Other errors are answered in the kit's format with `handleUnknownErrors`;
 * without it, Restify's own 4xx errors are left to Restify and anything else
 * gets Restify's 500 body without the error's text. See
 * `IKitRestifyMiddlewareOptions`.
 *
 * @param {IKitRestifyMiddlewareOptions} [options] - Logging and unknown-error handling.
 * @returns {Function} Restify error listener `(req, res, error, callback) => void`.
 *
 * @example
 * ```typescript
 * import restify from "restify";
 * import {
 *   KitRestifyMiddleware,
 *   KitRestifyNotFoundHandler,
 * } from "@wthek/restify-middleware";
 *
 * const server = restify.createServer();
 * server.on("NotFound", KitRestifyNotFoundHandler());
 * server.on("restifyError", KitRestifyMiddleware({ handleUnknownErrors: true }));
 * ```
 */
export function KitRestifyMiddleware(
  options?: IKitRestifyMiddlewareOptions,
): (req: Request, res: Response, error: unknown, callback: () => void) => void {
  const { log = false, handleUnknownErrors = false } = options ?? {};

  return (
    req: Request,
    res: Response,
    error: unknown,
    callback: () => void,
  ): void => {
    try {
      logError(error, req, log);

      if (res.headersSent) {
        return callback();
      }

      const out = handleUnknownErrors
        ? serializeKitError(toRestifyClientError(error), {
            handleUnknownErrors: true,
          })
        : serializeKitError(error);
      if (out) {
        sendSerializedError(res, out);
      } else if (!isRestifyClientError(error)) {
        sendMaskedRestifyError(res);
      }
    } catch {
      if (!res.headersSent) {
        sendMaskedRestifyError(res);
      }
    }
    return callback();
  };
}
