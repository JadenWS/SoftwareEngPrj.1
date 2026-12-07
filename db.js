const path = require('path');
const crypto = require('crypto');
// SQLite is built into Node 22.5+, so there is nothing extra to install
const { DatabaseSync } = require('node:sqlite');

// Everything the public is allowed to see. edit_token is deliberately NOT in this list.
const PUBLIC_COLUMNS = 'id, type, title, description, category, location, date, status, created_at';

// Makes a store (a thin layer over one SQLite file). Tests pass ':memory:' for a throwaway database.
function createStore(file) {
  const db = new DatabaseSync(file);
  // If another process is using the file for a moment, wait up to 3 seconds instead of failing
  db.exec('PRAGMA busy_timeout = 3000');

  db.exec(`
    CREATE TABLE IF NOT EXISTS posts (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      type        TEXT NOT NULL,
      title       TEXT NOT NULL,
      description TEXT,
      category    TEXT NOT NULL,
      location    TEXT,
      date        TEXT,
      edit_token  TEXT NOT NULL UNIQUE,
      status      TEXT NOT NULL DEFAULT 'active',
      created_at  TEXT NOT NULL
    )
  `);

  const insertPost = db.prepare(`
    INSERT INTO posts (type, title, description, category, location, date, edit_token, status, created_at)
    VALUES (@type, @title, @description, @category, @location, @date, @edit_token, 'active', @created_at)
  `);
  const selectByToken = db.prepare(`SELECT ${PUBLIC_COLUMNS} FROM posts WHERE edit_token = ?`);
  const updateByTokenStmt = db.prepare(`
    UPDATE posts
    SET type = @type, title = @title, description = @description,
        category = @category, location = @location, date = @date
    WHERE edit_token = @token
  `);
  const resolveByTokenStmt = db.prepare(`UPDATE posts SET status = 'resolved' WHERE edit_token = ?`);
  const deleteByTokenStmt = db.prepare('DELETE FROM posts WHERE edit_token = ?');

  // Saves a validated post. Returns the new id plus the private edit token,
  // which the poster needs to edit, resolve, or delete the post later.
  function createPost(post) {
    const edit_token = crypto.randomUUID();
    const info = insertPost.run({
      ...post,
      edit_token,
      created_at: new Date().toISOString(),
    });
    return { id: Number(info.lastInsertRowid), edit_token };
  }

  // Lets a search for "100%" match the text "100%" instead of acting as a wildcard.
  function escapeLike(text) {
    return text.replace(/[\\%_]/g, (c) => '\\' + c);
  }

  // filters: { q, category, type, status }. status is 'active' (default), 'resolved' or 'all'.
  // Values always go in as parameters (?), never glued into the SQL text.
  function listPosts({ q, category, type, status = 'active' } = {}) {
    const where = [];
    const params = [];
    if (status !== 'all') {
      where.push('status = ?');
      params.push(status);
    }
    if (category) {
      where.push('category = ?');
      params.push(category);
    }
    if (type) {
      where.push('type = ?');
      params.push(type);
    }
    if (q) {
      const like = `%${escapeLike(q)}%`;
      where.push(`(title LIKE ? ESCAPE '\\' OR description LIKE ? ESCAPE '\\')`);
      params.push(like, like);
    }
    const sql = `
      SELECT ${PUBLIC_COLUMNS} FROM posts
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      ORDER BY created_at DESC, id DESC
    `;
    return db.prepare(sql).all(...params);
  }

  function getByToken(token) {
    return selectByToken.get(token) || null;
  }

  // The three functions below return true if a post with that token existed.
  function updateByToken(token, post) {
    return updateByTokenStmt.run({ ...post, token }).changes > 0;
  }

  function resolveByToken(token) {
    return resolveByTokenStmt.run(token).changes > 0;
  }

  function deleteByToken(token) {
    return deleteByTokenStmt.run(token).changes > 0;
  }

  function countAll() {
    return db.prepare('SELECT COUNT(*) AS n FROM posts').get().n;
  }

  function close() {
    db.close();
  }

  return { createPost, listPosts, getByToken, updateByToken, resolveByToken, deleteByToken, countAll, close };
}

// The store the running app uses. It is only opened when something asks for it, so simply
// loading this file (for example in a test) never touches the real database file.
// DB_PATH lets you point it at a different file.
let appStore;
function getStore() {
  if (!appStore) {
    appStore = createStore(process.env.DB_PATH || path.join(__dirname, 'lostfound.db'));
  }
  return appStore;
}

module.exports = { getStore, createStore };
