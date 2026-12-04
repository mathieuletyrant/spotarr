import { expect, test } from "bun:test";
import fc from "fast-check";
import { openDatabase } from "../../db";
import { candidate } from "../../testing/arbitraries";
import { ShareRepository } from "./repository";
import { CandidateSchema } from "./types";

// A Candidate as an Identification may return it: sometimes out of bounds.
const maybeInvalid = fc
  .tuple(candidate, fc.constantFrom(0.5, 2, -1))
  .map(([c, confidence]) => ({ ...c, confidence }));

// #95: a finish that failed half-way left new frames on a PROCESSING Share.
test("a finish writes everything or nothing", async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.array(maybeInvalid, { maxLength: 3 }),
      fc.integer({ min: 0, max: 3 }),
      async (cs, n) => {
        const shares = new ShareRepository(await openDatabase(":memory:"));
        const id = await shares.create({ text: "x" }, "text");
        await shares.claimNext();
        const frames = Array.from({ length: n }, (_, i) => ({
          atMs: i,
          thumbnail: new Uint8Array([i]),
        }));
        const valid = cs.every((c) => CandidateSchema.safeParse(c).success);

        const finish = shares.finish(
          id,
          { status: "READY", extractors: [], clues: {}, candidates: cs, frames },
          10,
        );
        if (valid) await finish;
        else await expect(finish).rejects.toThrow();

        const share = await shares.get(id);
        expect(share?.identification.status).toBe(valid ? "READY" : "PROCESSING");
        expect(share?.frames.length).toBe(valid ? n : 0);
      },
    ),
    { numRuns: 30 },
  );
});
