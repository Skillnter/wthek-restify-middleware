import type { Request } from "restify";
import type { IKitRestifyMiddlewareOptions } from "../interfaces";

/**
 * Logs an error as the `log` option asks: with `console.error` for `true`, with
 * the given function for a function, and not at all otherwise.
 *
 * @param {unknown} error - The error the listener received.
 * @param {Request} req - The request being answered.
 * @param {IKitRestifyMiddlewareOptions["log"]} log - The `log` option.
 * @returns {void} Does not return a value.
 */
export const logError = (
  error: unknown,
  req: Request,
  log: IKitRestifyMiddlewareOptions["log"],
): void => {
  if (typeof log === "function") {
    log(error, req);
  } else if (log) {
    console.error(error);
  }
};
