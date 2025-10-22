// analyzer.js
//This module performs the string analysis and parses natural-language queries (heuristic-based).
// exports: analyzeString(value) -> properties
//          parseNaturalLanguageQuery(query) -> { ok: true, parsedFilters: {...} } or { ok:false, error: '...' }

import crypto from 'node:crypto'

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

// Compute frequency map (counts every character including spaces and punctuation)
function buildFrequencyMap(value) {
  const map = {};
  for (const ch of value) {
    map[ch] = (map[ch] || 0) + 1;
  }
  return map;
}

// Basic palindrome checker: case-insensitive, ignores non-alphanumeric characters by default
function isPalindrome(value) {
  // normalize: keep only letters and numbers
  const normalized = value.toLowerCase().replace(/[^a-z0-9]/g, '');
  return normalized === normalized.split('').reverse().join('');
}

function wordCount(value) {
  const trimmed = value.trim();
  if (trimmed === '') return 0;
  // split by any whitespace sequence
  return trimmed.split(/\s+/).length;
}

function uniqueCharacters(value) {
  const set = new Set(value.split(''));
  return set.size;
}

function analyzeString(value) {
  const length = value.length;
  const wc = wordCount(value);
  const freq = buildFrequencyMap(value);
  const unique = uniqueCharacters(value);
  const pal = isPalindrome(value);
  const hash = sha256(value);
  return {
    length,
    is_palindrome: pal,
    unique_characters: unique,
    word_count: wc,
    sha256_hash: hash,
    character_frequency_map: freq
  };
}

/*
 Natural language parsing (simple heuristics):
 - "single word" => word_count = 1
 - "palindromic" or "palindrome" or "palindromic strings" => is_palindrome = true
 - "strings longer than N" => min_length = N+1 (i.e. strictly longer)
 - "strings longer than 10 characters" -> min_length = 11
 - "strings containing the letter z" -> contains_character = 'z'
 - "contain the first vowel" -> contains_character = 'a' (heuristic)
 - "strings with max length N", "strings shorter than N" -> max_length = N-1 etc.
 Note: This is intentionally small and rule-based (no external NLP libs).
*/
function parseNaturalLanguageQuery(q) {
  const s = q.toLowerCase();
  const filters = {};

  // single word
  if (s.includes('single word') || s.includes('single-word') || s.match(/\ball single word\b/)) {
    filters.word_count = 1;
  }

  // palindromic
  if (s.includes('palindromic') || s.includes('palindrome') || s.includes('palindromic strings') || s.includes('palindromic string')) {
    filters.is_palindrome = true;
  }

  // longer than N
  let m = s.match(/longer than (\d+)/);
  if (m) {
    const n = parseInt(m[1], 10);
    if (!Number.isNaN(n)) {
      filters.min_length = n + 1;
    }
  }

  // strings longer than N characters (explicit)
  m = s.match(/longer than (\d+)\s*characters?/);
  if (m) {
    const n = parseInt(m[1], 10);
    if (!Number.isNaN(n)) {
      filters.min_length = n + 1;
    }
  }

  // shorter than N
  m = s.match(/shorter than (\d+)/);
  if (m) {
    const n = parseInt(m[1], 10);
    if (!Number.isNaN(n)) {
      filters.max_length = n - 1;
    }
  }

  // containing the letter X
  m = s.match(/containing (?:the letter )?([a-z])/);
  if (!m) m = s.match(/contain(?:ing)? the letter ([a-z])/);
  if (m) {
    filters.contains_character = m[1];
  }

  // strings containing the letter z (explicit)
  if (s.includes('letter z') || s.includes('contains z') || s.includes('containing z') || s.includes('contain z')) {
    filters.contains_character = 'z';
  }

  // "first vowel" heuristic -> choose 'a'
  if (s.includes('first vowel')) {
    filters.contains_character = filters.contains_character || 'a';
  }

  // "strings longer than 10 characters" -> already handled

  // If no filters found, return error
  if (Object.keys(filters).length === 0) {
    return { ok: false, error: 'No parseable filters found' };
  }
  return { ok: true, parsedFilters: filters };
}

export {
  analyzeString,
  parseNaturalLanguageQuery
};
