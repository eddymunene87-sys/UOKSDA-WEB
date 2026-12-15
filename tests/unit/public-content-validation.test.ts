import assert from "node:assert/strict";
import test from "node:test";

import {
  reviewPublicContentSchema,
  submitPublicContentSchema,
} from "../../src/server/validations/public-content.schema";

test("public news accepts text content and rejects event-only fields", () => {
  assert.equal(
    submitPublicContentSchema.safeParse({
      type: "NEWS",
      title: "Church news update",
      summary: "A short public update for church members.",
      body: "The church update contains enough detail for a public notice.",
    }).success,
    true
  );
  assert.equal(
    submitPublicContentSchema.safeParse({
      type: "NEWS",
      title: "Church news update",
      summary: "A short public update for church members.",
      body: "The church update contains enough detail for a public notice.",
      eventStartsAt: "2026-12-20T08:00:00.000Z",
    }).success,
    false
  );
});

test("event submissions require valid ordered event dates", () => {
  const event = {
    type: "EVENT",
    title: "Church thanksgiving programme",
    summary: "Join the church for a thanksgiving programme.",
    body: "The programme includes worship, fellowship, and prayer.",
    eventStartsAt: "2026-12-20T08:00:00.000Z",
    eventEndsAt: "2026-12-20T10:00:00.000Z",
    eventLocation: "Main church",
  };

  assert.equal(submitPublicContentSchema.safeParse(event).success, true);
  assert.equal(
    submitPublicContentSchema.safeParse({
      ...event,
      eventStartsAt: undefined,
    }).success,
    false
  );
  assert.equal(
    submitPublicContentSchema.safeParse({
      ...event,
      eventEndsAt: "2026-12-20T07:00:00.000Z",
    }).success,
    false
  );
});

test("review rules require rejection reasons and reject privilege injection", () => {
  assert.equal(
    reviewPublicContentSchema.safeParse({ action: "PUBLISH" }).success,
    true
  );
  assert.equal(
    reviewPublicContentSchema.safeParse({ action: "REJECT" }).success,
    false
  );
  assert.equal(
    reviewPublicContentSchema.safeParse({
      action: "REJECT",
      reason: "Content needs correction.",
    }).success,
    true
  );
  assert.equal(
    reviewPublicContentSchema.safeParse({
      action: "PUBLISH",
      role: "SYSTEM_ADMINISTRATOR",
    }).success,
    false
  );
});
