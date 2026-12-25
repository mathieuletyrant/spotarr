import { MediaType } from "@spotarr/contract";
import { getAppLink } from "../../domain/app-link/use-cases/get-app-link";
import type { SettingsRepository } from "../../domain/settings/repository";
import { SpotarrError } from "../../errors";
import type { Rpcs } from "./types";

export function appLinkRpcs(settings: SettingsRepository): Rpcs<"getAppLink"> {
  return {
    getAppLink: async (req) => {
      const type = mediaTypeOf(req.type);
      return { link: await getAppLink(settings, type, req.tmdbId) };
    },
  };
}

function mediaTypeOf(type: MediaType): "MOVIE" | "TV" {
  if (type === MediaType.MOVIE) return "MOVIE";
  if (type === MediaType.TV) return "TV";
  throw new SpotarrError("invalid_input", "type must be MOVIE or TV");
}
