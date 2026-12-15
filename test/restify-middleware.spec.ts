import restify, { type Server } from "restify";
import type { Next, Request, Response } from "restify";
import type { AddressInfo } from "node:net";
import {
  BadRequestError,
  KitHttpError,
  KitHttpErrorConfig,
  NotFoundError,
  UnauthorizedError,
} from "http-error-kit";
import { KitGeneralError } from "http-error-kit/generic";
import {
  KitRestifyMiddleware,
  KitRestifyNotFoundHandler,
  type IKitRestifyMiddlewareOptions,
} from "../src";

type Route = (req: Request, res: Response) => unknown;

let server: Server;

const build = (
  route: Route,
  options?: IKitRestifyMiddlewareOptions,
  { notFound = true } = {},
): Server => {
  server = restify.createServer();
  server.use(restify.plugins.bodyParser({ maxBodySize: 20 }));
  server.get("/r", async (req: Request, res: Response) => {
    await route(req, res);
  });
  server.post("/json", (_req: Request, res: Response, next: Next) => {
    res.send({ ok: true });
    next();
  });
  if (notFound) server.on("NotFound", KitRestifyNotFoundHandler());
  server.on("restifyError", KitRestifyMiddleware(options));
  return server;
};

const request = async (app: Server, path = "/r", init?: RequestInit) => {
  await new Promise<void>((resolve) => app.listen(0, "127.0.0.1", resolve));
  const { port } = app.address() as AddressInfo;
  const res = await fetch(`http://127.0.0.1:${port}${path}`, init);
  const text = await res.text();
  return {
    status: res.status,
    type: res.headers.get("content-type") ?? "",
    headers: res.headers,
    text,
    json: () => JSON.parse(text),
  };
};

const postJson = (body: string) =>
  request(server, "/json", {
    method: "POST",
    body,
    headers: { "content-type": "application/json" },
  });

afterEach(async () => {
  KitHttpErrorConfig.resetFormatter();
  jest.restoreAllMocks();
  // Node 19+ drops fetch's idle keep-alive socket on close; Node 18 waits
  // for it to time out (about 4 s a test) unless it is closed here.
  server?.server.closeIdleConnections();
  await new Promise<void>((resolve) => server?.close(() => resolve()));
});

describe("kit errors", () => {
  it("sends status and JSON body of a KitGeneralError", async () => {
    const res = await request(
      build(() => {
        throw new BadRequestError("Invalid email", { field: "email" });
      }),
    );
    expect(res.status).toBe(400);
    expect(res.type).toMatch(/^application\/json/);
    expect(res.json()).toEqual({
      statusCode: 400,
      message: "Invalid email",
      details: { field: "email" },
    });
  });

  it("sends a KitHttpError with its formatter output", async () => {
    const res = await request(
      build(() => {
        throw new KitHttpError(409, "Taken").setFormatter((s, m) => ({
          code: s,
          error: m,
        }));
      }),
    );
    expect(res.status).toBe(409);
    expect(res.json()).toEqual({ code: 409, error: "Taken" });
  });

  it("sends the error's headers", async () => {
    const res = await request(
      build(async () => {
        await Promise.resolve();
        throw new UnauthorizedError("Token expired").setHeader(
          "WWW-Authenticate",
          'Bearer realm="api"',
        );
      }),
    );
    expect(res.status).toBe(401);
    expect(res.headers.get("www-authenticate")).toBe('Bearer realm="api"');
  });

  it("sends Problem Details as application/problem+json", async () => {
    KitHttpErrorConfig.useProblemDetails();
    const res = await request(
      build(() => {
        throw new NotFoundError("User 42 not found", { userId: "42" });
      }),
    );
    expect(res.status).toBe(404);
    expect(res.type).toMatch(/^application\/problem\+json/);
    expect(res.json()).toMatchObject({
      title: "Not Found",
      status: 404,
      detail: "User 42 not found",
      userId: "42",
    });
  });

  it("keeps a KitGeneralError created directly", async () => {
    const res = await request(
      build(() => {
        throw new KitGeneralError(422, "Unprocessable");
      }),
    );
    expect(res.status).toBe(422);
    expect(res.json()).toMatchObject({ message: "Unprocessable" });
  });
});

describe("unknown errors without handleUnknownErrors", () => {
  it.each([
    ["an Error", () => new Error("SECRET")],
    [
      "an Error with a 5xx statusCode",
      () => Object.assign(new Error("SECRET"), { statusCode: 503 }),
    ],
    [
      "an Error with only a 4xx status",
      () => Object.assign(new Error("SECRET"), { status: 400 }),
    ],
    ["a string", () => "SECRET"],
    ["null", () => null],
    ["an object", () => ({ status: 418, message: "SECRET" })],
  ])("answer %s with Restify's 500 body, masked", async (_n, make) => {
    const res = await request(
      build(() => {
        throw make();
      }),
    );
    expect(res.status).toBe(500);
    expect(res.text).not.toContain("SECRET");
    expect(res.json()).toEqual({
      code: "Internal",
      message: "Internal Server Error",
    });
  });

  it("leave Restify's own 4xx errors to Restify", async () => {
    build(() => undefined);
    const res = await postJson("{bad");
    expect(res.status).toBe(400);
    expect(res.json()).toMatchObject({ code: "InvalidContent" });
  });

  it("leave 405 and its Allow header to Restify", async () => {
    const res = await request(
      build(() => undefined),
      "/r",
      { method: "POST" },
    );
    expect(res.status).toBe(405);
    expect(res.headers.get("allow")).toBe("GET");
    expect(res.json()).toMatchObject({ code: "MethodNotAllowed" });
  });
});

describe("unknown errors with handleUnknownErrors", () => {
  const on = { handleUnknownErrors: true };

  it.each([
    ["an Error", () => new Error("SECRET")],
    ["a string", () => "SECRET"],
    ["null", () => null],
    ["an object", () => ({ status: 418, message: "SECRET" })],
  ])("mask %s as a 500", async (_n, make) => {
    const res = await request(
      build(() => {
        throw make();
      }, on),
    );
    expect(res.status).toBe(500);
    expect(res.type).toMatch(/^application\/json/);
    expect(res.json()).toEqual({
      statusCode: 500,
      message: "Internal Server Error",
    });
  });

  it("are masked as Problem Details when that is on", async () => {
    KitHttpErrorConfig.useProblemDetails();
    const res = await request(
      build(() => {
        throw new Error("SECRET");
      }, on),
    );
    expect(res.status).toBe(500);
    expect(res.type).toMatch(/^application\/problem\+json/);
    expect(res.text).not.toContain("SECRET");
  });

  it("keep status and message of invalid JSON", async () => {
    build(() => undefined, on);
    const res = await postJson("{bad");
    expect(res.status).toBe(400);
    expect(res.type).toMatch(/^application\/json/);
    expect(res.json().message).toMatch(/^Invalid JSON/);
  });

  it("keep status and message of a payload that is too large", async () => {
    build(() => undefined, on);
    const res = await postJson(JSON.stringify({ a: "0123456789012345678901" }));
    expect(res.status).toBe(413);
    expect(res.json()).toEqual({
      statusCode: 413,
      message: "Request body size exceeds 20",
    });
  });

  it("keep 405 and its Allow header, in the kit's format", async () => {
    const res = await request(
      build(() => undefined, on),
      "/r",
      {
        method: "POST",
      },
    );
    expect(res.status).toBe(405);
    expect(res.headers.get("allow")).toBe("GET");
    expect(res.json()).toEqual({
      statusCode: 405,
      message: "POST is not allowed",
    });
  });

  it("hide the message of other 4xx errors", async () => {
    const res = await request(
      build(() => {
        throw Object.assign(new Error("SECRET"), { statusCode: 409 });
      }, on),
    );
    expect(res.status).toBe(409);
    expect(res.json()).toEqual({ statusCode: 409, message: "Conflict" });
  });

  it("answer unknown routes in the kit's format without the handler", async () => {
    const res = await request(
      build(() => undefined, on, { notFound: false }),
      "/missing",
    );
    expect(res.status).toBe(404);
    expect(res.json()).toEqual({
      statusCode: 404,
      message: "/missing does not exist",
    });
  });
});

describe("unknown routes", () => {
  it("answer 404 in the kit's format", async () => {
    const res = await request(
      build(() => undefined),
      "/missing?q=1",
    );
    expect(res.status).toBe(404);
    expect(res.type).toMatch(/^application\/json/);
    expect(res.json()).toEqual({ statusCode: 404, message: "Not Found" });
  });

  it("carry the path, without the query, as the Problem Details instance", async () => {
    KitHttpErrorConfig.useProblemDetails();
    const res = await request(
      build(() => undefined),
      "/missing?q=1",
    );
    expect(res.status).toBe(404);
    expect(res.type).toMatch(/^application\/problem\+json/);
    expect(res.json()).toMatchObject({
      title: "Not Found",
      status: 404,
      instance: "/missing",
    });
  });

  it("are Restify's own body without the handler", async () => {
    const res = await request(
      build(() => undefined, undefined, { notFound: false }),
      "/missing",
    );
    expect(res.status).toBe(404);
    expect(res.json()).toMatchObject({ code: "ResourceNotFound" });
  });
});

describe("logging and failures", () => {
  it("logs with console.error when log is true", async () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {
      /* silenced */
    });
    const error = new BadRequestError();
    await request(
      build(
        () => {
          throw error;
        },
        { log: true },
      ),
    );
    expect(spy).toHaveBeenCalledWith(error);
  });

  it("calls a custom logger with the error and the request", async () => {
    const log = jest.fn();
    const error = new BadRequestError();
    await request(
      build(
        () => {
          throw error;
        },
        { log },
      ),
    );
    expect(log).toHaveBeenCalledWith(
      error,
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("answers a masked 500 when the logger fails", async () => {
    const res = await request(
      build(
        () => {
          throw new BadRequestError();
        },
        {
          log: () => {
            throw new Error("logger down");
          },
        },
      ),
    );
    expect(res.status).toBe(500);
    expect(res.json()).toEqual({
      code: "Internal",
      message: "Internal Server Error",
    });
  });

  it("does nothing once headers are sent", () => {
    const callback = jest.fn();
    const res = { headersSent: true, send: jest.fn() } as unknown as Response;
    KitRestifyMiddleware()({} as Request, res, new BadRequestError(), callback);
    expect(res.send).not.toHaveBeenCalled();
    expect(callback).toHaveBeenCalled();
  });

  it("does not answer twice when the logger fails after headers were sent", () => {
    const callback = jest.fn();
    const res = { headersSent: true, send: jest.fn() } as unknown as Response;
    KitRestifyMiddleware({
      log: () => {
        throw new Error("x");
      },
    })({} as Request, res, new BadRequestError(), callback);
    expect(res.send).not.toHaveBeenCalled();
    expect(callback).toHaveBeenCalled();
  });
});
