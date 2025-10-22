import crypto from 'node:crypto';
import { getAll, findById, findByValue, insert, removeById} from '../storage/jsonStore.js';
import { analyzeString, parseNaturalLanguageQuery } from '../utils/analyzer.js';

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function nowISO() {
  return new Date().toISOString();
}

function buildRecord(value) {
  const props = analyzeString(value);
  const id = props.sha256_hash;
  return {
    id,
    value,
    properties: props,
    created_at: nowISO()
  };
}

// POST /strings
async function createString(req, res) {
  const body = req.body;
  if (!body || typeof body !== 'object') {
    return res.status(400).json({ error: 'Invalid request body' });
  }
  if (!body.hasOwnProperty('value')) {
    return res.status(400).json({ error: 'Missing "value" field' });
  }
  if (typeof body.value !== 'string') {
    return res.status(422).json({ error: '"value" must be a string' });
  }

  const value = body.value;
  const id = sha256(value);
  const existing = findById(id);
  if (existing) {
    return res.status(409).json({ error: 'String already exists' });
  }

  const record = buildRecord(value);
  insert(record);
  return res.status(201).json(record);
}

// GET /strings/:value
async function getStringByValue(req, res) {
  const raw = req.params.value;
  if (typeof raw !== 'string') return res.status(400).json({ error: 'Invalid path parameter' });

  // value is URL encoded on client side. We compare exact value.
  const decoded = decodeURIComponent(raw);
  const record = findByValue(decoded);
  if (!record) return res.status(404).json({ error: 'String not found' });
  return res.status(200).json(record);
}

// DELETE /strings/:value
async function deleteStringByValue(req, res) {
  const decoded = decodeURIComponent(req.params.value);
  const record = findByValue(decoded);
  if (!record) return res.status(404).json({ error: 'String not found' });
  removeById(record.id);
  return res.status(204).send();
}

// GET /strings with filters
// Query params: is_palindrome, min_length, max_length, word_count, contains_character
async function getAllStrings(req, res) {
  const q = req.query;
  // parse and validate
  const filters = {};

  if (q.is_palindrome !== undefined) {
    const v = String(q.is_palindrome).toLowerCase();
    if (v === 'true' || v === 'false') {
      filters.is_palindrome = v === 'true';
    } else {
      return res.status(400).json({ error: 'Invalid is_palindrome value (must be true/false)' });
    }
  }
  if (q.min_length !== undefined) {
    const n = parseInt(q.min_length, 10);
    if (Number.isNaN(n) || n < 0) return res.status(400).json({ error: 'Invalid min_length' });
    filters.min_length = n;
  }
  if (q.max_length !== undefined) {
    const n = parseInt(q.max_length, 10);
    if (Number.isNaN(n) || n < 0) return res.status(400).json({ error: 'Invalid max_length' });
    filters.max_length = n;
  }
  if (filters.min_length !== undefined && filters.max_length !== undefined && filters.min_length > filters.max_length) {
    return res.status(400).json({ error: 'min_length cannot be greater than max_length' });
  }
  if (q.word_count !== undefined) {
    const n = parseInt(q.word_count, 10);
    if (Number.isNaN(n) || n < 0) return res.status(400).json({ error: 'Invalid word_count' });
    filters.word_count = n;
  }
  if (q.contains_character !== undefined) {
    const s = String(q.contains_character);
    if (s.length !== 1) return res.status(400).json({ error: 'contains_character must be a single character' });
    filters.contains_character = s.toLowerCase();
  }

  const all = getAll();
  const data = all.filter(record => {
    const p = record.properties;
    if (filters.is_palindrome !== undefined && p.is_palindrome !== filters.is_palindrome) return false;
    if (filters.min_length !== undefined && p.length < filters.min_length) return false;
    if (filters.max_length !== undefined && p.length > filters.max_length) return false;
    if (filters.word_count !== undefined && p.word_count !== filters.word_count) return false;
    if (filters.contains_character !== undefined) {
      // case-insensitive search in value
      if (!record.value.toLowerCase().includes(filters.contains_character)) return false;
    }
    return true;
  });

  return res.status(200).json({
    data,
    count: data.length,
    filters_applied: filters
  });
}

// GET /strings/filter-by-natural-language?query=...
async function filterByNaturalLanguage(req, res) {
  const q = req.query.query;
  if (!q || typeof q !== 'string') return res.status(400).json({ error: 'Missing query parameter' });

  const parsed = parseNaturalLanguageQuery(q);
  if (!parsed.ok) return res.status(400).json({ error: 'Unable to parse natural language query', details: parsed.error });

  // check for conflicting filters (example: min_length > max_length)
  const pf = parsed.parsedFilters;
  if (pf.min_length !== undefined && pf.max_length !== undefined && pf.min_length > pf.max_length) {
    return res.status(422).json({ error: 'Parsed query resulted in conflicting filters' });
  }

  // reuse getAll logic: create a fake req.query and call getAllStrings logic (but we will filter here directly)
  const all = getAll();
  const data = all.filter(record => {
    const p = record.properties;
    if (pf.is_palindrome !== undefined && p.is_palindrome !== pf.is_palindrome) return false;
    if (pf.min_length !== undefined && p.length < pf.min_length) return false;
    if (pf.max_length !== undefined && p.length > pf.max_length) return false;
    if (pf.word_count !== undefined && p.word_count !== pf.word_count) return false;
    if (pf.contains_character !== undefined) {
      if (!record.value.toLowerCase().includes(pf.contains_character)) return false;
    }
    return true;
  });

  return res.status(200).json({
    data,
    count: data.length,
    interpreted_query: {
      original: q,
      parsed_filters: pf
    }
  });
}

export {
  createString,
  getStringByValue,
  deleteStringByValue,
  getAllStrings,
  filterByNaturalLanguage
};
