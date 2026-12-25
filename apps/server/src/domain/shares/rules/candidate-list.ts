import type { Candidate, Share } from "../types";

// A Candidate with the Share that found it.
export type ListedCandidate = { candidate: Candidate; share: Share };

// Every Candidate of the history, one per title, and the Shares that have
// none. `shares` is the whole history, newest first: a title found by several
// Shares is kept once, with the newest of them.
export function candidateList(shares: Share[]) {
  const candidates: ListedCandidate[] = [];
  const sharesWithoutCandidate: Share[] = [];
  const seen = new Set<string>();

  for (const share of shares) {
    if (share.candidates.length === 0) sharesWithoutCandidate.push(share);
    for (const candidate of share.candidates) {
      // A movie and a TV show can share a TMDB id: the type tells them apart.
      const title = `${candidate.type}-${candidate.tmdbId}`;
      if (seen.has(title)) continue;
      seen.add(title);
      candidates.push({ candidate, share });
    }
  }
  return { candidates, sharesWithoutCandidate };
}
