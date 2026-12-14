import assert from "node:assert/strict";

import {
  getNairobiGracePeriodEnd,
  isNairobiTransitionEligible,
  nairobiDateAt,
} from "../src/lib/dates/nairobi-date.ts";

// Official regime end date: 14 December 2026.
const officialEnd = new Date("2026-12-14T00:00:00.000Z");

const graceEnd = getNairobiGracePeriodEnd(officialEnd);

// Seven days later, at 23:59:59.999 EAT.
assert.equal(
  graceEnd.toISOString(),
  "2026-12-21T20:59:59.999Z"
);

// Nairobi midnight must correspond to 21:00 UTC on the previous day.
assert.equal(
  nairobiDateAt(2026, 12, 14).toISOString(),
  "2026-12-13T21:00:00.000Z"
);

// The transition must not be allowed at the exact grace deadline.
assert.equal(
  isNairobiTransitionEligible(graceEnd, graceEnd),
  false
);

// It must become eligible one millisecond after the deadline.
assert.equal(
  isNairobiTransitionEligible(
    graceEnd,
    new Date(graceEnd.getTime() + 1)
  ),
  true
);

console.log("Nairobi date utility tests passed: 4/4");