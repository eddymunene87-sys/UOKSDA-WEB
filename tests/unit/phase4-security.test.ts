import assert from "node:assert/strict";
import test from "node:test";

import {
  getNairobiGracePeriodEnd,
  isNairobiTransitionEligible,
  nairobiDateAt,
} from "../../src/lib/dates/nairobi-date";
import { isSameOriginRequest } from "../../src/lib/security/request-security";
import { isAuthorizedCronRequest } from "../../src/lib/security/cron-security";
import { getClientIp } from "../../src/lib/security/client-ip";
import {
  createProtectedDownloadUrl,
  verifyProtectedDownloadSignature,
} from "../../src/server/storage/download-link";

test("Nairobi grace period ends at 23:59:59.999 EAT", () => {
  const officialEnd = new Date("2026-12-14T00:00:00.000Z");
  const graceEnd = getNairobiGracePeriodEnd(officialEnd);

  assert.equal(graceEnd.toISOString(), "2026-12-21T20:59:59.999Z");
  assert.equal(
    nairobiDateAt(2026, 12, 14).toISOString(),
    "2026-12-13T21:00:00.000Z"
  );
});

test("Nairobi transition becomes eligible only after grace deadline", () => {
  const graceEnd = getNairobiGracePeriodEnd(
    new Date("2026-12-14T00:00:00.000Z")
  );

  assert.equal(isNairobiTransitionEligible(graceEnd, graceEnd), false);
  assert.equal(
    isNairobiTransitionEligible(
      graceEnd,
      new Date(graceEnd.getTime() + 1)
    ),
    true
  );
});

test("same-origin validation accepts matching origins", () => {
  const request = new Request("https://church.example/api/test", {
    headers: { origin: "https://church.example" },
  });

  assert.equal(isSameOriginRequest(request), true);
});

test("same-origin validation rejects missing and foreign origins", () => {
  assert.equal(
    isSameOriginRequest(
      new Request("https://church.example/api/test")
    ),
    false
  );
  assert.equal(
    isSameOriginRequest(
      new Request("https://church.example/api/test", {
        headers: { origin: "https://attacker.example" },
      })
    ),
    false
  );
});

test("same-origin validation handles 12 URL and origin combinations", () => {
  const combinations = [
    ["https://church.example", "https://church.example", true],
    ["https://church.example", "https://church.example/", true],
    ["http://localhost:3000", "http://localhost:3000", true],
    ["https://church.example/api", "https://attacker.example", false],
    ["https://church.example/api", "", false],
    ["https://church.example/api", "null", false],
    ["https://church.example/api", "::::", false],
    ["https://church.example/api", "http://church.example", false],
    ["https://church.example/api", "https://sub.church.example", false],
    ["https://church.example:443/api", "https://church.example", true],
    ["https://church.example/api", "https://church.example.evil.example", false],
    ["ftp://church.example/api", "ftp://church.example", false],
  ] as const;

  for (const [requestUrl, origin, expected] of combinations) {
    const headers = new Headers();
    if (origin) headers.set("origin", origin);
    assert.equal(
      isSameOriginRequest(new Request(requestUrl, { headers })),
      expected
    );
  }
});

test("client IP trusts only the deployment-specific proxy header", () => {
  const previous = {
    nodeEnv: process.env.NODE_ENV,
    vercel: process.env.VERCEL,
  };
  const setNodeEnv = (value: string) => {
    Object.defineProperty(process.env, "NODE_ENV", {
      value,
      writable: true,
      configurable: true,
      enumerable: true,
    });
  };

  try {
    setNodeEnv("production");
    process.env.VERCEL = "1";
    assert.equal(
      getClientIp(
        new Request("https://church.example", {
          headers: {
            "x-vercel-forwarded-for": "203.0.113.7",
            "x-forwarded-for": "198.51.100.8",
          },
        })
      ),
      "203.0.113.7"
    );
    assert.equal(
      getClientIp(
        new Request("https://church.example", {
          headers: { "x-forwarded-for": "198.51.100.8" },
        })
      ),
      undefined
    );

    process.env.VERCEL = "0";
    assert.equal(
      getClientIp(
        new Request("https://church.example", {
          headers: { "x-forwarded-for": "198.51.100.8" },
        })
      ),
      undefined
    );

    setNodeEnv("development");
    assert.equal(
      getClientIp(
        new Request("http://localhost:3000", {
          headers: { "x-forwarded-for": "198.51.100.8, 203.0.113.4" },
        })
      ),
      "198.51.100.8"
    );
  } finally {
    if (previous.nodeEnv === undefined) {
      Reflect.deleteProperty(process.env, "NODE_ENV");
    } else {
      setNodeEnv(previous.nodeEnv);
    }
    if (previous.vercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = previous.vercel;
  }
});

test("cron authorization requires a strong secret and exact Bearer value", () => {
  const secret = "a".repeat(32);
  process.env.CRON_SECRET = secret;

  assert.equal(
    isAuthorizedCronRequest(
      new Request("https://church.example/api/internal", {
        headers: { authorization: `Bearer ${secret}` },
      })
    ),
    true
  );
  assert.equal(
    isAuthorizedCronRequest(
      new Request("https://church.example/api/internal", {
        headers: { authorization: `Bearer ${"b".repeat(32)}` },
      })
    ),
    false
  );
  assert.equal(
    isAuthorizedCronRequest(
      new Request("https://church.example/api/internal")
    ),
    false
  );

  process.env.CRON_SECRET = "too-short";
  assert.equal(
    isAuthorizedCronRequest(
      new Request("https://church.example/api/internal", {
        headers: { authorization: "Bearer too-short" },
      })
    ),
    false
  );
});

test("protected download signatures bind document, version, expiry, and key", () => {
  const priorSecret = process.env.DOCUMENT_DOWNLOAD_SECRET;
  process.env.DOCUMENT_DOWNLOAD_SECRET = "d".repeat(48);

  try {
    const link = createProtectedDownloadUrl(
      "documents/test/report.pdf",
      {
        documentId: "document-1",
        versionId: "version-1",
        downloadFileName: "report.pdf",
      }
    );
    const query = new URLSearchParams(link.split("?")[1]);
    const input = {
      storageKey: query.get("key")!,
      expiresAt: Number(query.get("expires")),
      downloadFileName: query.get("filename")!,
      documentId: query.get("documentId")!,
      versionId: query.get("versionId")!,
      signature: query.get("signature")!,
    };

    assert.equal(verifyProtectedDownloadSignature(input), true);
    assert.equal(
      verifyProtectedDownloadSignature({
        ...input,
        documentId: "other-document",
      }),
      false
    );
    assert.equal(
      verifyProtectedDownloadSignature({
        ...input,
        versionId: "other-version",
      }),
      false
    );
    assert.equal(
      verifyProtectedDownloadSignature({
        ...input,
        storageKey: "documents/test/other.pdf",
      }),
      false
    );
    assert.equal(
      verifyProtectedDownloadSignature({
        ...input,
        expiresAt: Math.floor(Date.now() / 1000) - 1,
      }),
      false
    );
  } finally {
    if (priorSecret === undefined) {
      delete process.env.DOCUMENT_DOWNLOAD_SECRET;
    } else {
      process.env.DOCUMENT_DOWNLOAD_SECRET = priorSecret;
    }
  }
});
