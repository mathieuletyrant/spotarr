import { expect, test } from "bun:test";
import fc from "fast-check";
import { candidate, rule } from "../../../testing/arbitraries";
import { candidatesToAutoAdd } from "./candidates-to-auto-add";

const candidates = fc.array(candidate, { maxLength: 4 });
const rules = fc.array(rule, { maxLength: 5 });
const today = "2026-10-14";

test("only Candidates not in the library, by enabled Rules, in their order", () => {
  fc.assert(
    fc.property(candidates, rules, (cs, rs) => {
      const added = candidatesToAutoAdd(cs, rs, today);
      expect(added.length).toBeLessThanOrEqual(cs.length);
      for (const { candidate, rule } of added) {
        expect(candidate.libraryState).toBe("ABSENT");
        expect(rule.enabled).toBe(true);
        if (rule.type) expect(candidate.type).toBe(rule.type);
      }
      const order = added.map((a) => cs.indexOf(a.candidate));
      expect(order).toEqual([...order].sort((a, b) => a - b));
    }),
  );
});

test("a disabled Rule changes nothing", () => {
  fc.assert(
    fc.property(candidates, rules, (cs, rs) => {
      const enabled = rs.filter((r) => r.enabled);
      expect(candidatesToAutoAdd(cs, rs, today)).toEqual(candidatesToAutoAdd(cs, enabled, today));
    }),
  );
});

// An Action that downloads wins over one that keeps for later, whatever the Rules' order.
test("the Rules' order changes neither which Candidates nor whether they are requested", () => {
  fc.assert(
    fc.property(candidates, rules, (cs, rs) => {
      const outcome = (ordered: typeof rs) =>
        candidatesToAutoAdd(cs, ordered, today).map((a) => ({
          candidate: a.candidate,
          requested: a.rule.action === "SEERR_REQUEST",
        }));
      expect(outcome([...rs].reverse())).toEqual(outcome(rs));
    }),
  );
});
