/**
 * AniList (public GraphQL API, no key): when the next episode of what you're
 * watching airs, and anime that fit your taste. Results are cached briefly so
 * the API is asked rarely.
 */
import type { Anime } from '@/types/models';
import { normalizeText } from '@/lib/text';
import { ANIME_SEARCH_ALIASES } from '../image-search/providers';
import { normalizeGenres, toAniListGenre } from './genres';

const ENDPOINT = 'https://graphql.anilist.co';
const TIMEOUT_MS = 10_000;

async function query<T>(text: string, variables: Record<string, unknown>, signal?: AbortSignal): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  signal?.addEventListener('abort', () => controller.abort(), { once: true });
  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query: text, variables }),
      signal: controller.signal,
    });
    if (!response.ok) return null;
    return ((await response.json()) as { data?: T }).data ?? null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function cached<T>(key: string, maxAgeMs: number): T | undefined {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return undefined;
    const { at, value } = JSON.parse(raw) as { at: number; value: T };
    return Date.now() - at < maxAgeMs ? value : undefined;
  } catch {
    return undefined;
  }
}

function remember(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify({ at: Date.now(), value }));
  } catch {
    // Storage full or blocked – just ask again next time.
  }
}

const searchTitle = (title: string) => ANIME_SEARCH_ALIASES[normalizeText(title)]?.q ?? title;

// ---------- Next episodes ----------

export interface Airing {
  episode: number;
  /** Unix ms */
  airingAt: number;
}

/** Next airing episode per anime id (only for shows that are still airing). */
export async function fetchAiring(anime: readonly Anime[], signal?: AbortSignal): Promise<Record<string, Airing>> {
  if (anime.length === 0) return {};
  const key = `dn-airing:${anime.map((a) => a.id + normalizeText(a.title)).sort().join('|')}`;
  const hit = cached<Record<string, Airing>>(key, 3 * 3_600_000);
  if (hit) return hit;

  // One request: an aliased Media lookup per anime.
  const fields = anime.map((_, i) => `m${i}: Media(search: $s${i}, type: ANIME, sort: SEARCH_MATCH) { nextAiringEpisode { episode airingAt } }`).join('\n');
  const vars = Object.fromEntries(anime.map((a, i) => [`s${i}`, searchTitle(a.title)]));
  const text = `query (${anime.map((_, i) => `$s${i}: String`).join(', ')}) {\n${fields}\n}`;
  const data = await query<Record<string, { nextAiringEpisode: { episode: number; airingAt: number } | null } | null>>(text, vars, signal);
  if (!data) return {};
  const result: Record<string, Airing> = {};
  anime.forEach((a, i) => {
    const next = data[`m${i}`]?.nextAiringEpisode;
    if (next) result[a.id] = { episode: next.episode, airingAt: next.airingAt * 1000 };
  });
  remember(key, result);
  return result;
}

export function airingLabel(airing: Airing, now = Date.now()): string {
  const days = Math.round((airing.airingAt - now) / 86_400_000);
  const when = days <= 0 ? 'heute' : days === 1 ? 'morgen' : `in ${days} Tagen`;
  return `Folge ${airing.episode} ${when}`;
}

// ---------- Recommendations ----------

export interface Recommendation {
  id: number;
  title: string;
  coverUrl?: string;
  genres: string[];
  episodes?: number;
  score?: number;
  year?: number;
}

/** Your favourite genres, weighted by how much you liked each anime. */
export function tasteGenres(anime: readonly Anime[], limit = 2): string[] {
  const weights = new Map<string, number>();
  for (const a of anime) {
    const rating = Math.max(a.sharedRating ?? 0, ((a.dennisRating ?? 0) + (a.nadineRating ?? 0)) / 2);
    const weight = (a.status === 'completed' || a.status === 'watching' ? 2 : 1) + rating;
    for (const genre of normalizeGenres(a.genres)) weights.set(genre, (weights.get(genre) ?? 0) + weight);
  }
  return [...weights]
    .sort((a, b) => b[1] - a[1])
    .map(([genre]) => toAniListGenre(genre))
    .filter((g, i, all): g is string => !!g && all.indexOf(g) === i)
    .slice(0, limit);
}

const RECOMMEND_QUERY = `query ($genres: [String]) {
  Page(perPage: 30) {
    media(type: ANIME, genre_in: $genres, isAdult: false, sort: [SCORE_DESC, POPULARITY_DESC], format_in: [TV, MOVIE], popularity_greater: 20000) {
      id title { romaji english } coverImage { extraLarge large } genres episodes averageScore seasonYear
    }
  }
}`;

type Media = {
  id: number;
  title: { romaji?: string | null; english?: string | null };
  coverImage?: { extraLarge?: string | null; large?: string | null };
  genres?: string[];
  episodes?: number | null;
  averageScore?: number | null;
  seasonYear?: number | null;
};

export async function fetchRecommendations(anime: readonly Anime[], signal?: AbortSignal, limit = 12): Promise<Recommendation[]> {
  const genres = tasteGenres(anime);
  if (genres.length === 0) return [];
  const key = `dn-recs:${genres.join(',')}`;
  let list = cached<Recommendation[]>(key, 12 * 3_600_000);
  if (!list) {
    const data = await query<{ Page: { media: Media[] } }>(RECOMMEND_QUERY, { genres }, signal);
    if (!data) return [];
    list = data.Page.media.map((m) => ({
      id: m.id,
      title: m.title.english || m.title.romaji || 'Ohne Titel',
      coverUrl: m.coverImage?.extraLarge ?? m.coverImage?.large ?? undefined,
      genres: normalizeGenres(m.genres ?? []),
      episodes: m.episodes ?? undefined,
      score: m.averageScore ?? undefined,
      year: m.seasonYear ?? undefined,
    }));
    remember(key, list);
  }
  // Leave out what's already on your list (by any known title).
  const known = new Set(anime.flatMap((a) => [normalizeText(a.title), normalizeText(searchTitle(a.title))]));
  return list.filter((r) => !known.has(normalizeText(r.title))).slice(0, limit);
}
