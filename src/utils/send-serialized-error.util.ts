import type { Response } from "restify";
import type { ISerializedKitError } from "http-error-kit";

/**
 * Sends the response `serializeKitError` built: its status, headers, content
 * type (`application/problem+json` under Problem Details) and JSON body. The
 * body is sent with `sendRaw`, past Restify's formatters.
 *
 * @param {Response} res - The Restify response.
 * @param {ISerializedKitError} out - The serialized error.
 * @returns {void} Does not return a value.
 */
export const sendSerializedError = (
  res: Response,
  out: ISerializedKitError,
): void => {
  for (const [name, value] of Object.entries(out.headers)) {
    res.setHeader(name, value);
  }
  res.setHeader("Content-Type", out.contentType);
  res.status(out.status);
  res.sendRaw(JSON.stringify(out.body));
};
