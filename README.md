# Official @wthek Extension – Restify Middleware for `http-error-kit`

**Seamless Restify Error Handling with @wthek**

_Built for applications powered by [http-error-kit][http-error-kit], this middleware ensures that all `http-error-kit` errors are properly formatted and returned with the correct HTTP status codes._

> 💡 What the HEK?! Need a hassle-free way to manage error responses for `http-error-kit` errors in Restify? `@wthek/restify-middleware` has got you covered!

![GitHub Workflow Status](https://img.shields.io/github/actions/workflow/status/skillnter/wthek-restify-middleware/main.yml)
[![npm version](https://img.shields.io/npm/v/%40wthek%2Frestify-middleware?color=brightgreen)](https://www.npmjs.com/package/@wthek/restify-middleware)
[![GitHub license](https://img.shields.io/github/license/skillnter/wthek-restify-middleware?color=brightgreen)](LICENSE)
![NPM Type Definitions](https://img.shields.io/npm/types/%40wthek%2Frestify-middleware)
[![GitHub Issues](https://img.shields.io/github/issues/Skillnter/wthek-restify-middleware)](https://github.com/Skillnter/wthek-restify-middleware/issues)
[![Codacy Badge](https://app.codacy.com/project/badge/Coverage/f672583cdb534cfd8eb16b71249ba35c)](https://app.codacy.com/gh/Skillnter/wthek-restify-middleware/dashboard?utm_source=gh&utm_medium=referral&utm_content=&utm_campaign=Badge_coverage)
[![Codacy Badge](https://app.codacy.com/project/badge/Grade/f672583cdb534cfd8eb16b71249ba35c)](https://app.codacy.com/gh/Skillnter/wthek-restify-middleware/dashboard?utm_source=gh&utm_medium=referral&utm_content=&utm_campaign=Badge_grade)
![npms.io (final)](https://img.shields.io/npms-io/maintenance-score/%40wthek%2Frestify-middleware?color=brightgreen)
![npm](https://img.shields.io/npm/dy/%40wthek%2Frestify-middleware)
[![Bundle Size](https://img.shields.io/bundlejs/size/%40wthek%2Frestify-middleware)](https://bundlejs.com/?q=%40wthek%2Frestify-middleware)
[![Socket Badge](https://socket.dev/api/badge/npm/package/@wthek/restify-middleware/)](https://socket.dev/npm/package/@wthek/restify-middleware/overview/)
[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-121013?logo=github&logoColor=white)](https://skillnter.github.io/wthek-restify-middleware/)
[![Github Sponsors](https://img.shields.io/badge/GitHub%20Sponsors-30363D?&logo=GitHub-Sponsors&logoColor=EA4AAA)](https://github.com/sponsors/Skillnter)
[![Open Collective](https://img.shields.io/badge/Open%20Collective-3385FF?logo=open-collective&logoColor=white)](https://opencollective.com/skillnter)
[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-ffdd00?&logo=buy-me-a-coffee&logoColor=black)](https://www.buymeacoffee.com/skillnter)
[![Patreon](https://img.shields.io/badge/Patreon-F96854?logo=patreon&logoColor=white)](https://www.patreon.com/skillnter)
[![PayPal](https://img.shields.io/badge/PayPal-003087?logo=paypal&logoColor=fff)](https://www.paypal.me/skillnte)

## Features

- **Official `http-error-kit` Extension** – The recommended error handler for Restify apps.
- **Status, headers and body** – Sends the error's status code, its headers (`WWW-Authenticate`, `Allow`, `Retry-After`) and its body.
- **Problem Details** – With `KitHttpErrorConfig.useProblemDetails()`, responses are RFC 9457 Problem Details sent as `application/problem+json`.
- **Nothing leaks** – Unknown errors become a 500 with only the status phrase, with or without `handleUnknownErrors`. Restify's default would send the error's text.
- **Restify's own errors** – Unknown route, method not allowed, invalid JSON and payload too large keep their status, also with `handleUnknownErrors`.
- **Unknown routes** – `KitRestifyNotFoundHandler()` answers them with a 404 in the same format.
- **`headersSent` Protection** – Does nothing once the response has been sent.
- **Configurable Logging** – Console logging or a custom logger callback (Bunyan, Winston, Pino).
- **Restify 10, 11 and 12**, ES modules and CommonJS.

## Table of Content

- [Installation](#installation)
- [Usage](#usage)
- [Options](#options)
- [Responses](#responses)
- [How It Works](#how-it-works)
- [Why Use @wthek/restify-middleware?](#why-use-wthekrestify-middleware)
- [Migrating from 1.x](#migrating-from-1x)
- [AI Agent Integration](#ai-agent-integration)
- [Explore More WTHek Extensions](#explore-more-wthek-extensions)
- [People](#people)
- [Donations](#donations)
- [License](#license)

## Installation

```console
npm install @wthek/restify-middleware http-error-kit
```

> **Peer dependencies:** `restify` (10, 11 or 12), and `http-error-kit` 2.x installed next to this package, as above. Your app and this package then share one copy of the kit, including its formatter configuration.

> **Node.js:** Restify 10 and 11 run on Node.js 22 or earlier: on Node.js 23 and later they fail to load (they need the `http_parser` binding Node.js removed). Restify 12 runs on Node.js 22 and later. This package itself has no such limit.

## Usage

Attach `KitRestifyMiddleware()` to the `restifyError` event, and `KitRestifyNotFoundHandler()` to the `NotFound` event.

```javascript
import restify from "restify";
import { BadRequestError } from "http-error-kit";
import {
  KitRestifyMiddleware,
  KitRestifyNotFoundHandler,
} from "@wthek/restify-middleware";

const server = restify.createServer();

server.use(restify.plugins.queryParser());
server.use(restify.plugins.bodyParser());

server.get("/test", async () => {
  throw new BadRequestError("Invalid request");
});

// Unknown routes, then every error
server.on("NotFound", KitRestifyNotFoundHandler());
server.on("restifyError", KitRestifyMiddleware({ handleUnknownErrors: true }));

server.listen(3000, () => {
  console.log("Server listening on http://localhost:3000");
});
```

Errors reach the listener when a handler passes them to `next(err)`, or when an `async` handler throws.

`KitRestifyNotFoundHandler()` is optional. Without it, unknown routes get Restify's `ResourceNotFound` body (in the kit's format with `handleUnknownErrors`, with Restify's message).

**With Options**

```javascript
server.on(
  "restifyError",
  KitRestifyMiddleware({
    log: true, // Logs errors via console.error
    handleUnknownErrors: true, // Answers every error in the kit's format
  }),
);
```

**Custom Logger**

```javascript
server.on(
  "restifyError",
  KitRestifyMiddleware({
    log: (error, req) => {
      // Custom logger callback (e.g. Bunyan, Winston, Pino)
      req.log ? req.log.error(error) : console.error(error);
    },
  }),
);
```

## Options

| Option                | Type                                | Default | Description                                                                                                                                                                                                                                                                                                                                       |
| --------------------- | ----------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `log`                 | `boolean \| ((error, req) => void)` | `false` | When `true`, logs via `console.error`. When a function, uses your custom callback.                                                                                                                                                                                                                                                                |
| `handleUnknownErrors` | `boolean`                           | `false` | When `true`, errors that aren't kit errors are answered in the kit's format: Restify's own 4xx errors keep their status and message, other errors become a 500 with only the status phrase. When `false`, Restify's own 4xx errors get Restify's default response, and anything else Restify's 500 body with the message "Internal Server Error". |

## Responses

Kit errors are sent as `serializeKitError()` from `http-error-kit` returns them:

- **Status:** the error's status code.
- **Headers:** headers set on the error with `setHeader()` or `setHeaders()`, such as `WWW-Authenticate`, `Allow` or `Retry-After`.
- **Content type:** `application/problem+json` for Problem Details, otherwise `application/json`.
- **Body:** the error's JSON body, sent with `res.sendRaw()`, past Restify's formatters.

```javascript
// Default
throw new NotFoundError("User not found");
// 404, application/json
// { "statusCode": 404, "message": "User not found" }

// With KitHttpErrorConfig.useProblemDetails()
throw new NotFoundError("User not found", { userId: "42" });
// 404, application/problem+json
// { "type": "https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.5",
//   "title": "Not Found", "status": 404, "detail": "User not found", "userId": "42" }
```

**Errors that aren't kit errors**

| Error                                                                                  | `handleUnknownErrors: true`                                    | `handleUnknownErrors: false`                                      |
| -------------------------------------------------------------------------------------- | -------------------------------------------------------------- | ----------------------------------------------------------------- |
| Restify's own 4xx (unknown route, method not allowed, invalid JSON, payload too large) | Kit format, status and message kept                            | Restify's default body, status and message kept                   |
| Other `Error` with a 4xx `statusCode`                                                  | Kit format, status kept, message replaced by the status phrase | Restify's default body, status and message kept                   |
| Anything else (`Error`, 5xx, strings, objects, `null`)                                 | Kit format, 500, "Internal Server Error"                       | 500, `{ "code": "Internal", "message": "Internal Server Error" }` |

Headers Restify sets itself, such as `Allow` on a 405, are kept.

Unknown routes get a `NotFoundError` with the request path (without the query string) as the Problem Details `instance`. Restify also fires the `NotFound` event for any error named `NotFoundError`, such as the kit's own: `KitRestifyNotFoundHandler()` leaves those to `KitRestifyMiddleware()`, so they keep their message.

## How It Works

- Listens on `restifyError`, which Restify emits for every error passed to `next(err)` or thrown in an `async` handler.
- Does nothing once the response has been sent.
- Kit errors (from either the ES module or the CommonJS build of `http-error-kit`) are sent with their status, headers, content type and body.
- Other errors are answered as in [Responses](#responses). After the listener, Restify sends its own response only for errors it left unanswered.
- If logging fails, the request still gets a masked 500.

## Why Use `@wthek/restify-middleware`?

- **No more manual error handling** – Status codes and headers come from the error class.
- **Consistent API responses** – Every error, including unknown routes, has the same format.
- **Nothing leaks** – Restify's default sends `"Error: <your message>"` for an unexpected error; this listener never does.
- **Works with `http-error-kit` formatters** – Custom formatters and Problem Details via `KitHttpErrorConfig`.

## Migrating from 1.x

- **Restify 10 or later:** the peer range is now `^10.0.0 || ^11.0.0 || ^12.0.0`. Restify 8 and 9 fail to load on Node.js 18 and later, which this package requires, so they never worked with it.
- **Content type:** Problem Details responses are sent as `application/problem+json` (1.x: `application/json`).
- **Headers:** headers set on an error with `setHeader()` are now sent (1.x dropped them).
- **Unknown errors without `handleUnknownErrors`:** an unexpected error is answered 500 with the message "Internal Server Error". In 1.x, Restify's default answered with the error's text (`"Error: <message>"`).
- **Restify's own errors with `handleUnknownErrors`:** unknown routes (404), method not allowed (405), invalid JSON (400) and payload too large (413) keep their status and message. 1.x answered all of them with 500.
- **New:** `KitRestifyNotFoundHandler()` for unknown routes.
- **Dependencies:** `http-response-status-code` is no longer a dependency of this package. Requires `http-error-kit` 2.x.

## AI Agent Integration

When building with AI coding assistants (Claude Code, Cursor, GitHub Copilot, Antigravity, Devin), add the following directive to your project's `.cursorrules`, `.github/copilot-instructions.md`, or system prompt:

```markdown
### Restify Error Handling Rule

- Always throw or forward semantic error classes from `http-error-kit` (e.g., `BadRequestError`, `NotFoundError`, `UnauthorizedError`) inside Restify route handlers: `throw` in `async` handlers, or `return next(err)`.
- In Restify server setup, attach `@wthek/restify-middleware`: `server.on("NotFound", KitRestifyNotFoundHandler())` and `server.on("restifyError", KitRestifyMiddleware({ handleUnknownErrors: true }))`.
- On Node.js 23 or later, use Restify 12; Restify 10 and 11 run on Node.js 22 or earlier.
- For validation errors, use companion transformers (e.g., `@wthek/zod-transformer`, `@wthek/valibot-transformer`).
```

## Explore More WTHek Extensions

The WTHek ecosystem continues to grow with new extensions to simplify error handling across various frameworks and libraries. Stay updated with the latest tools that integrate seamlessly with `http-error-kit`.

**Check out the official list of extensions**: [Official Extensions List](https://github.com/Skillnter/http-error-kit/wiki/Official-Extensions-List)

## People

The original author of the project is [Himanshu Bansal][skillnter]

## Sponsorship & Support

`@wthek/restify-middleware` is free and open source. If it saves you time, here is how you can support its development.

### For companies

- **Sponsor the project:** [GitHub Sponsors](https://github.com/sponsors/Skillnter). Company sponsors get their logo in this README.
- **Enterprise support:** available as part of the [Tidelift Subscription](https://tidelift.com/funding/github/npm/@wthek/restify-middleware). Tidelift gives you commercial support and maintenance for the open-source dependencies you use, and pays the maintainers of the exact packages you depend on.

### For individuals

- [GitHub Sponsors](https://github.com/sponsors/Skillnter)
- [Buy Me A Coffee](https://www.buymeacoffee.com/skillnter)
- [PayPal](https://www.paypal.me/skillnte)
- [Patreon](https://www.patreon.com/skillnter)
- [Open Collective](https://opencollective.com/skillnter)

You can also use the following:

![BTC: bc1p22h4nsad5d8ketyhuvf0vyva6unttxwzzqvkty5r839as0mlclgs72d3mf](https://img.shields.io/badge/BTC-bc1p22h4nsad5d8ketyhuvf0vyva6unttxwzzqvkty5r839as0mlclgs72d3mf-brightgreen)

![ETH: 0x1D59a291391a3CE17C63D5dC50F258Dc0Ab62889](https://img.shields.io/badge/ETH-0x1D59a291391a3CE17C63D5dC50F258Dc0Ab62889-brightgreen)

![BNB: 0x1D59a291391a3CE17C63D5dC50F258Dc0Ab62889](https://img.shields.io/badge/BNB-0x1D59a291391a3CE17C63D5dC50F258Dc0Ab62889-brightgreen)

## License

`@wthek/restify-middleware` project is open-sourced software licensed under the [MIT license](LICENSE) by [Himanshu Bansal][skillnter].

[skillnter]: https://github.com/Skillnter/
[http-error-kit]: https://www.npmjs.com/package/http-error-kit
