import express from 'express';
import bodyParser from "body-parser"
import cors from 'cors'

import {
  createString,
  getStringByValue,
  deleteStringByValue,
  getAllStrings,
  filterByNaturalLanguage
} from './controllers/stringController.js';

const app = express();
const PORT = process.env.PORT || 3000;
app.use(bodyParser.json());
app.use(cors());

// endpoints
app.post('/strings', createString);
app.get('/strings', getAllStrings);
app.get('/strings/filter-by-natural-language', filterByNaturalLanguage);
app.get('/strings/:value', getStringByValue);
app.delete('/strings/:value', deleteStringByValue);

// health
app.get('/', (req, res) => res.json({ ok: true, service: 'String Analyzer Service' }));

app.use((err, req, res, next) => {
  console.error('Unhandled error', err);
  res.status(500).json({ error: 'Internal Server Error' });
});

app.listen(PORT, () => {
  console.log(`String Analyzer Service listening on port ${PORT}`);
});
