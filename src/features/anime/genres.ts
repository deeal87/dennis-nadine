/**
 * One name per genre. Covers from MyAnimeList/AniList bring English genre
 * names, the app suggests German ones – both map to the same label here.
 */
const ALIASES: Record<string, string> = {
  adventure: 'Abenteuer',
  abenteuer: 'Abenteuer',
  comedy: 'Komödie',
  komödie: 'Komödie',
  komoedie: 'Komödie',
  romance: 'Romantik',
  romantik: 'Romantik',
  romanze: 'Romantik',
  sports: 'Sport',
  sport: 'Sport',
  'science fiction': 'Sci-Fi',
  'sci-fi': 'Sci-Fi',
  scifi: 'Sci-Fi',
  supernatural: 'Übernatürlich',
  übernatürlich: 'Übernatürlich',
  suspense: 'Spannung',
  spannung: 'Spannung',
  psychological: 'Psycho',
  music: 'Musik',
  musik: 'Musik',
  'award winning': 'Preisgekrönt',
  gourmet: 'Essen',
  'avant garde': 'Avantgarde',
  'mahou shoujo': 'Magical Girl',
  'slice of life': 'Slice of Life',
  mystery: 'Mystery',
  drama: 'Drama',
  fantasy: 'Fantasy',
  horror: 'Horror',
  action: 'Action',
  thriller: 'Thriller',
  mecha: 'Mecha',
  film: 'Film',
  movie: 'Film',
};

export function canonicalGenre(name: string): string {
  const trimmed = name.trim().replace(/\s+/g, ' ');
  return ALIASES[trimmed.toLowerCase()] ?? trimmed;
}

/** Canonical names, without duplicates, order kept. */
export function normalizeGenres(genres: readonly string[]): string[] {
  return [...new Set(genres.map(canonicalGenre).filter(Boolean))];
}

/** AniList genre names (its fixed list) for our canonical German labels. */
const ANILIST_GENRES: Record<string, string> = {
  Action: 'Action',
  Abenteuer: 'Adventure',
  Komödie: 'Comedy',
  Drama: 'Drama',
  Fantasy: 'Fantasy',
  Horror: 'Horror',
  'Magical Girl': 'Mahou Shoujo',
  Mecha: 'Mecha',
  Musik: 'Music',
  Mystery: 'Mystery',
  Psycho: 'Psychological',
  Romantik: 'Romance',
  'Sci-Fi': 'Sci-Fi',
  'Slice of Life': 'Slice of Life',
  Sport: 'Sports',
  Übernatürlich: 'Supernatural',
  Spannung: 'Thriller',
  Thriller: 'Thriller',
};

export function toAniListGenre(label: string): string | undefined {
  return ANILIST_GENRES[canonicalGenre(label)];
}
