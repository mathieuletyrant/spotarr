import type { ShareRepository } from "../repository";
import { candidateList } from "../rules/candidate-list";

// The whole history as titles, for an app that shows titles rather than Shares.
export async function listCandidates({ shares }: { shares: ShareRepository }) {
  return candidateList(await shares.all());
}
