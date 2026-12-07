import { describe, expect, it } from 'vitest';
import { canonicalGenre, normalizeGenres } from './genres';

describe('genres', () => {
  it('maps English and German names to one label', () => {
    expect(canonicalGenre('Adventure')).toBe('Abenteuer');
    expect(canonicalGenre(' romance ')).toBe('Romantik');
    expect(canonicalGenre('Isekai')).toBe('Isekai');
  });

  it('removes duplicates after mapping', () => {
    expect(normalizeGenres(['Adventure', 'Abenteuer', 'Comedy', 'Action'])).toEqual(['Abenteuer', 'Komödie', 'Action']);
  });
});
