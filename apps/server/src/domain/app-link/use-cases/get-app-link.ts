import { tmdbFrom } from "../../settings/adapters";
import type { SettingsRepository } from "../../settings/repository";

type MediaType = "MOVIE" | "TV";

export type AppLink = { name: string; url: string };

// A title's page in another app, from the link set for its type in Settings.
// None when no link is set, or when the id its template asks for is unknown.
export async function getAppLink(
  settings: SettingsRepository,
  type: MediaType,
  tmdbId: number,
): Promise<AppLink | undefined> {
  const current = await settings.get();
  const { name, movieUrl, tvUrl } = current.appLink;
  const template = type === "MOVIE" ? movieUrl : tvUrl;
  if (!template) return undefined;

  let url = template.replaceAll("{tmdbId}", String(tmdbId));
  if (url.includes("{tvdbId}")) {
    // Only a TV show has a TVDB id, and TMDB is asked only when the link wants it.
    // TMDB not answering only costs the link.
    const tvdbId =
      type === "TV"
        ? await tmdbFrom(current)
            .tvdbId(tmdbId)
            .catch(() => undefined)
        : undefined;
    if (tvdbId === undefined) return undefined;
    url = url.replaceAll("{tvdbId}", String(tvdbId));
  }
  return { name, url };
}
