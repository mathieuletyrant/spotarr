import { expect, test } from "bun:test";
import fc from "fast-check";
import type { JellyfinItem } from "../../../integrations/jellyfin/client";
import { addition, history } from "../../../testing/arbitraries";
import { collectionChanges, spottedTitles } from "./collection-changes";

const title = fc.record({
  type: fc.constantFrom("MOVIE" as const, "TV" as const),
  tmdbId: fc.integer({ min: 1, max: 4 }),
});
const titles = fc.uniqueArray(title, { selector: (t) => `${t.type}${t.tmdbId}`, maxLength: 5 });
// Jellyfin item ids are unique; a title can have two copies (HD and 4K).
const library = fc
  .array(
    fc.record({
      type: title.map((t) => t.type),
      tmdbId: title.map((t) => t.tmdbId),
      played: fc.boolean(),
    }),
    {
      maxLength: 8,
    },
  )
  .map((items): JellyfinItem[] => items.map((item, i) => ({ ...item, id: `item${i}` })));
const current = fc.uniqueArray(fc.constantFrom<string>("item0", "item1", "item2", "item9"), {
  maxLength: 4,
});

test("after the changes the Collection holds exactly what is wanted, and a second sync changes nothing", () => {
  fc.assert(
    fc.property(titles, library, current, (spotted, items, now) => {
      const changes = collectionChanges(spotted, items, now);
      for (const id of changes.add) expect(now).not.toContain(id);
      for (const id of changes.remove) expect(now).toContain(id);

      const after = [...now.filter((id) => !changes.remove.includes(id)), ...changes.add];
      const again = collectionChanges(spotted, items, after);
      expect(again.add).toEqual([]);
      expect(again.remove).toEqual([]);
    }),
  );
});

test("each spotted title is counted once: in the Collection, watched, or not in Jellyfin", () => {
  fc.assert(
    fc.property(titles, library, current, (spotted, items, now) => {
      const { titles, watched, notInJellyfin } = collectionChanges(spotted, items, now);
      expect(titles + watched + notInJellyfin).toBe(spotted.length);
    }),
  );
});

test("the spotted titles: each title once, every one with an Addition that did not fail", () => {
  fc.assert(
    fc.property(
      history,
      fc.array(fc.array(addition, { maxLength: 4 }), { maxLength: 30 }),
      (shares, additions) => {
        const withAdditions = shares.map((share, i) => ({
          ...share,
          additions: additions[i] ?? [],
        }));
        const spotted = spottedTitles(withAdditions);
        const keys = spotted.map((t) => `${t.type}${t.tmdbId}`);
        expect(new Set(keys).size).toBe(keys.length);

        const succeeded = withAdditions
          .flatMap((s) => s.additions)
          .filter((a) => a.status !== "FAILED");
        expect(new Set(keys)).toEqual(new Set(succeeded.map((a) => `${a.type}${a.tmdbId}`)));
      },
    ),
  );
});
