import type { Response } from "restify";

/**
 * Sends Restify's own 500 body, `{ code: "Internal", message }`, with only the
 * status phrase as the message. Restify's default would send the error's text.
 *
 * @param {Response} res - The Restify response.
 * @returns {void} Does not return a value.
 */
export const sendMaskedRestifyError = (res: Response): void => {
  res.send(500, { code: "Internal", message: "Internal Server Error" });
};
