# Campus Lost & Found Board

A simple web app where anyone on campus can post something they lost or found,
and search what others have posted. No accounts: each post gets a private edit link.

## Run it

**You need:** Node.js 22.5 or newer (check with `node -v`). Nothing else, the SQLite database is built into Node.

1. Open a terminal **in the folder that contains `server.js` and `package.json`**
   (in VS Code: File > Open Folder, then Terminal > New Terminal).
2. Install the one dependency (Express):

   ```bash
   npm install
   ```

3. *(Optional)* add sample posts for a demo:

   ```bash
   npm run seed
   ```

4. Start the app:

   ```bash
   npm start
   ```

   You should see `Lost & Found running at http://localhost:3000`.
5. Open **http://localhost:3000** in your browser. Don't double-click `index.html`; the page needs the server.

**Troubleshooting**

- `EADDRINUSE`: port 3000 is busy. Use another port: `PORT=3001 npm start` (PowerShell: `$env:PORT=3001; npm start`).
- Category list empty or "Could not reach the server": the server isn't running, or you opened the page from a file or Live Server instead of `localhost:3000`.
- Want an empty board? Stop the server and delete `lostfound.db`. Check `http://localhost:3000/api/health` to confirm the server is up.

## Tests

```bash
npm test
```

Runs 30 automated tests (database, handlers, validation) with Node's built-in test runner. No server needed.

## Features (user stories)

- [x] Post something lost or found
- [x] Browse posts
- [x] Search posts by keyword (title and description)
- [x] Filter posts by category and lost/found
- [x] Get a private edit link when you post
- [x] Mark a post resolved (hidden from the main list; tick "Include resolved" to see it)
- [x] Posts are saved in a database and survive restarts

A post needs a title, description, category and date (location is optional). The date box starts as today, future dates are rejected, and "Clear filters" resets the search in one click.

## How it works

| Method | Path | What it does |
|---|---|---|
| GET | `/api/health` | Quick check that the server is running |
| GET | `/api/listings?q=&category=&type=&status=` | Browse, search and filter (active posts by default) |
| POST | `/api/listings` | Create a post; returns the private edit link |
| GET | `/api/listings/edit/:token` | Load your own post |
| PUT | `/api/listings/edit/:token` | Update your post |
| POST | `/api/listings/edit/:token/resolve` | Mark your post resolved |
| DELETE | `/api/listings/edit/:token` | Delete your post |

Files:

- `server.js` - Express routes (thin)
- `handlers.js` - the app logic and validation of search/filter input
- `validation.js` - rules for new and edited posts
- `db.js` - SQLite database access
- `public/` - the web pages (`index.html` + `app.js`, `edit.html` + `edit.js`, shared `common.js`)
- `test/` - automated tests
- `docs/` - Project proposal, Requirements.md, and the final UML documentation (use-case, sequence and class diagrams)

## Design notes

- **No accounts.** Each post gets a random UUID token (`crypto.randomUUID()`). Only someone who has the
  edit link can change the post. The token is never included in the public listings.
- **SQL injection:** every value goes into queries as a parameter, never pasted into the SQL text.
- **Cross-site scripting:** the pages build cards with `textContent`, so post text can't run as code.
- **Stack:** Node.js, Express, SQLite (built into Node), plain HTML/CSS/JavaScript.

## Known limits

- Anyone with the edit link can change the post, so keep it private. If the link is lost, the post can't be edited.
- No spam protection or rate limiting.
