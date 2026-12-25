import { S3Client } from "@aws-sdk/client-s3";
import { afterEach, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { createR2Storage } = await import("../r2");

const storage = createR2Storage({
  accountId: "account",
  accessKeyId: "id",
  secretAccessKey: "secret",
  bucket: "bucket",
});

afterEach(() => {
  vi.restoreAllMocks();
});

// `send` is overloaded and the callback form, the one the types pick here, returns void.
const answer = (response: object) =>
  vi.spyOn(S3Client.prototype, "send").mockReturnValue(Promise.resolve(response) as never);

it("fails when R2 answers OK but left objects undeleted", async () => {
  answer({ Errors: [{ Key: "a", Code: "InternalError" }] });
  await expect(storage.delete(["a", "b"])).rejects.toThrow("InternalError");
});

it("deletes quietly when every object is gone", async () => {
  answer({});
  await expect(storage.delete(["a"])).resolves.toBeUndefined();
});
