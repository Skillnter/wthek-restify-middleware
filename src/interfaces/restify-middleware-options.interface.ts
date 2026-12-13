import type { Request } from "restify";

/**
 * Configuration options for `KitRestifyMiddleware`.
 *
 * @example
 * ```typescript
 * import type { IKitRestifyMiddlewareOptions } from "@wthek/restify-middleware";
 *
 * const options: IKitRestifyMiddlewareOptions = {
 *   log: true,
 *   handleUnknownErrors: true,
 * };
 * ```
 */
export interface IKitRestifyMiddlewareOptions {
  /**
   * Logs every error the listener sees. `true` logs with `console.error`; a
   * function receives the error and the request (for Bunyan, Winston, Pino).
   *
   * @default false
   */
  // eslint-disable-next-line no-unused-vars
  log?: boolean | ((error: unknown, req: Request) => void);

  /**
   * Answers errors that aren't `http-error-kit` errors in the kit's format too.
   * Restify's own 4xx errors (unknown route, method not allowed, invalid JSON,
   * payload too large) keep their status and message; anything else becomes a
   * 500 that reveals nothing.
   *
   * When `false`, Restify's own 4xx errors get Restify's default response, and
   * anything else Restify's 500 body with only "Internal Server Error" as its
   * message (Restify's default would send the error's text).
   *
   * @default false
   */
  handleUnknownErrors?: boolean;
}
