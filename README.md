# String Analyzer Service (Node.js)

## Overview
A RESTful service that analyzes strings and stores computed properties:
- length
- is_palindrome (case-insensitive, non-alphanumeric ignored)
- unique_characters
- word_count
- sha256_hash
- character_frequency_map

## Endpoints
1. POST `/strings`
2. GET `/strings/:value`
3. GET `/strings` (with query filters)
4. GET `/strings/filter-by-natural-language?query=...`
5. DELETE `/strings/:value`

Refer to the spec for expected response structure and error codes.

## Setup (local)
1. Clone repo.
2. `npm install`
3. Ensure `data/strings.json` exists (the repo includes an empty array).
4. `npm start` (or `npm run dev` if you have nodemon)

By default the server runs on `http://localhost:3000`. To change port, set `PORT` environment variable.

## Run tests
A simple `test_requests.sh` is included. Make it executable and run:
```bash
chmod +x test_requests.sh
./test_requests.sh
