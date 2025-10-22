// const fs = require('fs');
// const path = require('path');

// const DB_FILE = path.join(__dirname, '..', 'data', 'strings.json');

// function readAll() {
//   try {
//     const raw = fs.readFileSync(DB_FILE, 'utf8');
//     return JSON.parse(raw || '[]');
//   } catch (err) {
//     // if file missing, initialize
//     try {
//       fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
//       fs.writeFileSync(DB_FILE, '[]', 'utf8');
//       return [];
//     } catch (e) {
//       throw e;
//     }
//   }
// }

// function writeAll(data) {
//   fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
// }

// function getAll() {
//   return readAll();
// }

// function findById(id) {
//   const all = readAll();
//   return all.find(r => r.id === id) || null;
// }

// function findByValue(value) {
//   const all = readAll();
//   return all.find(r => r.value === value) || null;
// }

// function insert(record) {
//   const all = readAll();
//   all.push(record);
//   writeAll(all);
//   return record;
// }

// function removeById(id) {
//   const all = readAll();
//   const kept = all.filter(r => r.id !== id);
//   writeAll(kept);
// }

// export {
//   getAll,
//   findById,
//   findByValue,
//   insert,
//   removeById
// };

import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

// In an ES Module environment, we must derive __dirname manually.
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_FILE = path.join(__dirname, '..', 'data', 'strings.json');

/**
 * Reads all records from the database file. Initializes the file/directory if it doesn't exist.
 * @returns {Array<Object>} The list of records.
 */
const readAll = () => {
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    return JSON.parse(raw || '[]');
  } catch (err) {
    // If file missing, attempt to create the directory and initialize the file
    if (err.code === 'ENOENT') {
      try {
        fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
        fs.writeFileSync(DB_FILE, '[]', 'utf8');
        return [];
      } catch (e) {
        console.error(`Error initializing database: ${e.message}`);
        throw e;
      }
    }
    console.error(`Error reading database: ${err.message}`);
    throw err;
  }
};

/**
 * Writes all records back to the database file.
 * @param {Array<Object>} data - The data array to write.
 */
const writeAll = (data) => {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
};

const getAll = () => readAll();

const findById = (id) => {
  const all = readAll();
  return all.find(r => r.id === id) || null;
};

const findByValue = (value) => {
  const all = readAll();
  return all.find(r => r.value === value) || null;
};

const insert = (record) => {
  const all = readAll();
  all.push(record);
  writeAll(all);
  return record;
};

const removeById = (id) => {
  const all = readAll();
  const kept = all.filter(r => r.id !== id);
  if (kept.length < all.length) {
    writeAll(kept);
  }
};

export {
  getAll,
  findById,
  findByValue,
  insert,
  removeById
};
