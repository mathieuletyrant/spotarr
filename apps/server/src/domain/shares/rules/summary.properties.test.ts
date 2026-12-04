import { expect, test } from "bun:test";
import fc from "fast-check";
import { addition, candidate, identificationStatus } from "../../../testing/arbitraries";
import { addedCountOf, candidateStatusOf, summaryOf } from "./summary";

const candidates = fc.array(candidate, { maxLength: 4 });
const additions = fc.array(addition, { maxLength: 6 });

// #117: a Retry that found fewer Candidates showed "3/2".
test("the added count never exceeds the Candidates", () => {
  fc.assert(
    fc.property(candidates, additions, (cs, as) => {
      const count = addedCountOf(cs, as);
      expect(count).toBeGreaterThanOrEqual(0);
      expect(count).toBeLessThanOrEqual(cs.length);
    }),
  );
});

test("a Share being identified reads in progress, whatever else", () => {
  fc.assert(
    fc.property(
      fc.constantFrom("QUEUED", "PROCESSING" as const),
      candidates,
      additions,
      (s, cs, as) => {
        expect(summaryOf(s, cs, as)).toBe("IN_PROGRESS");
      },
    ),
  );
});

test("only a Share being identified reads in progress", () => {
  fc.assert(
    fc.property(
      fc.constantFrom("READY", "NO_MATCH", "FAILED" as const),
      candidates,
      additions,
      (s, cs, as) => {
        expect(summaryOf(s, cs, as)).not.toBe("IN_PROGRESS");
      },
    ),
  );
});

test("a failed latest Addition makes a failed Share", () => {
  fc.assert(
    fc.property(identificationStatus, candidates, additions, addition, (s, cs, as, last) => {
      fc.pre(s !== "QUEUED" && s !== "PROCESSING");
      expect(summaryOf(s, cs, [...as, { ...last, status: "FAILED" }])).toBe("FAILED");
    }),
  );
});

test("a Candidate's status: only one that can be added carries a failure, and none is automatic", () => {
  fc.assert(
    fc.property(candidate, additions, (c, as) => {
      const status = candidateStatusOf(c, as);
      if (status.failure !== undefined) expect(status.status).toBe("CAN_ADD");
      if (status.status === "CAN_ADD") expect(status.automatic).toBe(false);
    }),
  );
});

test("a Candidate's status follows its Library state alone", () => {
  fc.assert(
    fc.property(candidate, additions, (c, as) => {
      const status: string = candidateStatusOf(c, as).status;
      const expected = {
        ABSENT: "CAN_ADD",
        REQUESTED: "REQUESTED",
        PARTIAL: "ALREADY_PRESENT",
        AVAILABLE: "ALREADY_PRESENT",
      }[c.libraryState];
      expect(status).toBe(expected);
    }),
  );
});
