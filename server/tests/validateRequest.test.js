import test from "node:test";
import assert from "node:assert/strict";
import { validateRequest } from "../src/middlewares/validateRequest.js";

const runMiddleware = (middleware, req) =>
  new Promise((resolve) => {
    middleware(req, {}, (arg) => resolve(arg));
  });

test("validateRequest passes valid payload", async () => {
  const middleware = validateRequest({
    body: [{ field: "name", required: true, type: "string", minLength: 2 }]
  });

  const nextArg = await runMiddleware(middleware, { body: { name: "Java" }, query: {}, params: {} });
  assert.equal(nextArg, undefined);
});

test("validateRequest returns ApiError for invalid payload", async () => {
  const middleware = validateRequest({
    body: [{ field: "score", required: true, type: "number", min: 0, max: 100 }]
  });

  const nextArg = await runMiddleware(middleware, { body: { score: 120 }, query: {}, params: {} });
  assert.equal(nextArg.statusCode, 400);
  assert.equal(nextArg.code, "VALIDATION_ERROR");
  assert.ok(Array.isArray(nextArg.errors));
  assert.equal(nextArg.errors[0].field, "score");
});
