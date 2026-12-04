import { expect, test } from "bun:test";
import fc from "fast-check";
import { findDirectIds } from "./direct-ids";

// The ways a title's page is written: with or without "www." or "m.", a
// language, a slug, a query.
const imdbLink = fc
  .tuple(
    fc.constantFrom("https://www.", "https://m.", "http://", ""),
    fc.constantFrom("", "fr/", "de/"),
    fc.constantFrom("tt0816692", "tt15239678"),
    fc.constantFrom("", "/", "/?ref_=nv_sr_1"),
  )
  .map(([host, lang, id, rest]) => `${host}imdb.com/${lang}title/${id}${rest}`);
const tmdbLink = fc
  .tuple(
    fc.constantFrom("https://www.", ""),
    fc.constantFrom("movie", "tv"),
    fc.constantFrom("693134", "95396"),
    fc.constantFrom("", "-dune-part-two", "?language=fr-FR"),
  )
  .map(([host, kind, id, rest]) => `${host}themoviedb.org/${kind}/${id}${rest}`);
const text = fc
  .array(fc.oneof(imdbLink, tmdbLink, fc.constantFrom("Vu hier :", "\n", "lol")), { maxLength: 8 })
  .map((parts) => parts.join(" "));

// #94: the same link in the URL and in the text gave two Candidates.
test("a title is found once, however its links are written", () => {
  fc.assert(
    fc.property(text, (t) => {
      const keys = findDirectIds(t).map((id) => JSON.stringify(id));
      expect(new Set(keys).size).toBe(keys.length);
    }),
  );
});

test("at most 4 titles, and every one is in the text", () => {
  fc.assert(
    fc.property(text, (t) => {
      const ids = findDirectIds(t);
      expect(ids.length).toBeLessThanOrEqual(4);
      for (const id of ids) expect(t).toContain(String(id.id));
    }),
  );
});
