// The app's logic, kept apart from Express so it is easy to test.
// Each function returns { status, body } and server.js just sends it.

const { validatePost, CATEGORIES, TYPES } = require('./validation');

const STATUSES = ['active', 'resolved', 'all'];
const BAD_LINK = { status: 404, body: { errors: ['That edit link is not valid, or the post was deleted.'] } };

// Query-string values should be single strings. ?q=a&q=b arrives as an array, so reject it.
function readParam(value, errors, name) {
  if (value === undefined) return '';
  if (typeof value !== 'string') {
    errors.push(`${name} is not valid.`);
    return '';
  }
  return value.trim();
}

function validToken(token) {
  return typeof token === 'string' && token.length > 0 && token.length <= 64;
}

function makeHandlers(store) {
  return {
    categories() {
      return { status: 200, body: CATEGORIES };
    },

    // Stories 2-4: browse, search and filter all go through this one function.
    list(query = {}) {
      const errors = [];
      const q = readParam(query.q, errors, 'Search');
      let category = readParam(query.category, errors, 'Category');
      let type = readParam(query.type, errors, 'Type').toLowerCase();
      const status = readParam(query.status, errors, 'Status') || 'active';

      if (q.length > 100) errors.push('Search must be 100 characters or less.');
      if (category === 'All') category = '';
      if (type === 'all') type = '';
      if (category && !CATEGORIES.includes(category)) errors.push('Unknown category.');
      if (type && !TYPES.includes(type)) errors.push('Type must be lost or found.');
      if (!STATUSES.includes(status)) errors.push('Status must be active, resolved or all.');

      if (errors.length) return { status: 400, body: { errors } };
      return { status: 200, body: store.listPosts({ q, category, type, status }) };
    },

    // Story 1, now also returning the private edit link (story 5).
    create(body) {
      const { valid, errors, post } = validatePost(body);
      if (!valid) return { status: 400, body: { errors } };
      const saved = store.createPost(post);
      return {
        status: 201,
        body: {
          id: saved.id,
          message: 'Your post was created.',
          editPath: `/edit.html?token=${saved.edit_token}`,
        },
      };
    },

    // Story 5: the person with the private link can see their own post.
    getOwn(token) {
      const post = validToken(token) ? store.getByToken(token) : null;
      return post ? { status: 200, body: post } : BAD_LINK;
    },

    update(token, body) {
      if (!validToken(token)) return BAD_LINK;
      const { valid, errors, post } = validatePost(body);
      if (!valid) return { status: 400, body: { errors } };
      if (!store.updateByToken(token, post)) return BAD_LINK;
      return { status: 200, body: store.getByToken(token) };
    },

    // Story 6: mark as resolved, which hides it from the default listing.
    resolve(token) {
      if (!validToken(token) || !store.resolveByToken(token)) return BAD_LINK;
      return { status: 200, body: store.getByToken(token) };
    },

    remove(token) {
      if (!validToken(token) || !store.deleteByToken(token)) return BAD_LINK;
      return { status: 204, body: null };
    },
  };
}

module.exports = { makeHandlers };
