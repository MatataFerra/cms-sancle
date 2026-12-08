import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { decodeGrant, encodeGrant, localPath, LOCAL_ROOT } = await import("../local");

const SECRET = "test-secret-test-secret-test-secret";
const grant = {
  method: "PUT" as const,
  key: "properties/p/bookings/b/d",
  contentType: "application/pdf" as const,
  size: 10,
  exp: 2_000_000_000,
};

describe("local storage grants", () => {
  it("round-trips a signed grant", () => {
    expect(decodeGrant(encodeGrant(grant, SECRET), SECRET, 0)).toEqual(grant);
  });

  it("rejects another secret, a tampered payload and extra parts", () => {
    const token = encodeGrant(grant, SECRET);
    expect(decodeGrant(token, "another-secret-another-secret-xx", 0)).toBeNull();
    const [, signature] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ ...grant, size: 999 })).toString("base64url");
    expect(decodeGrant(`${forged}.${String(signature)}`, SECRET, 0)).toBeNull();
    expect(decodeGrant(`${token}.x`, SECRET, 0)).toBeNull();
    expect(decodeGrant("garbage", SECRET, 0)).toBeNull();
  });

  it("rejects expired grants", () => {
    const token = encodeGrant({ ...grant, exp: 100 }, SECRET);
    expect(decodeGrant(token, SECRET, 100_000)).toBeNull();
  });
});

describe("localPath", () => {
  it("stays inside the uploads folder", () => {
    expect(localPath("properties/a/b").startsWith(LOCAL_ROOT)).toBe(true);
  });

  it.each(["../secrets", "properties/../../x", "/etc/passwd", ""])("refuses %j", (key) => {
    expect(() => localPath(key)).toThrow();
  });
});
