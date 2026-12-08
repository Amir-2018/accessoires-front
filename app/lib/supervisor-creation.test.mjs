import assert from "node:assert/strict";
import test from "node:test";
import {
  buildSupervisorCreationPayload,
  getSupervisorCreationError,
  validateSupervisorForm,
} from "./supervisor-creation.ts";

test("accepts the documented field limits and trims account identifiers", () => {
  const values = {
    username: ` ${"u".repeat(80)} `,
    email: `${"a".repeat(155)}@x.io`,
    password: "p".repeat(100),
    confirmPassword: "p".repeat(100),
  };

  assert.deepEqual(validateSupervisorForm(values), {});
  assert.deepEqual(buildSupervisorCreationPayload(values), {
    username: "u".repeat(80),
    email: `${"a".repeat(155)}@x.io`,
    password: "p".repeat(100),
  });
  assert.deepEqual(validateSupervisorForm({
    username: "ab",
    email: "new@example.com",
    password: "12345678",
    confirmPassword: "12345678",
  }), {});
});

test("rejects usernames, emails, and passwords outside backend limits", () => {
  const errors = validateSupervisorForm({
    username: "x",
    email: `${"a".repeat(156)}@x.io`,
    password: "short",
    confirmPassword: "short",
  });

  assert.ok(errors.username);
  assert.ok(errors.email);
  assert.ok(errors.password);
});

test("rejects invalid email syntax and mismatched passwords", () => {
  const errors = validateSupervisorForm({
    username: "valid-user",
    email: "name@domain..com",
    password: "securepass",
    confirmPassword: "differentpass",
  });

  assert.ok(errors.email);
  assert.ok(errors.confirmPassword);
});

test("maps authorization and conflict responses to explicit states", () => {
  assert.equal(getSupervisorCreationError(401).kind, "unauthenticated");
  assert.equal(getSupervisorCreationError(403).kind, "forbidden");
  assert.equal(getSupervisorCreationError(409).kind, "conflict");
});
