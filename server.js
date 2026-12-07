const path = require('path');
const express = require('express');
const { getStore } = require('./db');
const { makeHandlers } = require('./handlers');

const app = express();
const PORT = process.env.PORT || 3000;
const h = makeHandlers(getStore());

app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Referrer-Policy', 'no-referrer');
  next();
});
app.use(express.json({ limit: '10kb' }));
app.use(express.static(path.join(__dirname, 'public')));

function send(res, result) {
  if (result.body === null) return res.status(result.status).end();
  res.status(result.status).json(result.body);
}

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.get('/api/categories', (req, res) => send(res, h.categories()));

// Public: browse, search and filter (?q=...&category=...&type=...&status=...)
app.get('/api/listings', (req, res) => send(res, h.list(req.query)));
app.post('/api/listings', (req, res) => send(res, h.create(req.body)));

// Private: only someone who has the edit token can use these
app.get('/api/listings/edit/:token', (req, res) => send(res, h.getOwn(req.params.token)));
app.put('/api/listings/edit/:token', (req, res) => send(res, h.update(req.params.token, req.body)));
app.post('/api/listings/edit/:token/resolve', (req, res) => send(res, h.resolve(req.params.token)));
app.delete('/api/listings/edit/:token', (req, res) => send(res, h.remove(req.params.token)));

// Last-resort error handling so bad JSON gets a clean message instead of a stack trace
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ errors: ['Request body is not valid JSON.'] });
  }
  console.error(err);
  res.status(500).json({ errors: ['Something went wrong. Please try again.'] });
});

if (require.main === module) {
  app.listen(PORT, () => console.log(`Lost & Found running at http://localhost:${PORT}`));
}

module.exports = app;
