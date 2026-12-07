// Adds some sample posts so the app has something to show in a demo.
// Run with: npm run seed   (only adds posts if the database is empty)
const { getStore } = require('./db');

const store = getStore();

if (store.countAll() > 0) {
  console.log('The database already has posts, so nothing was added.');
} else {
  const samples = [
    { type: 'lost', title: 'Black water bottle', description: 'Dented, with a green sticker on the side.', category: 'Other', location: 'Library, 2nd floor', date: '2026-11-03' },
    { type: 'found', title: 'Set of keys on a blue lanyard', description: 'Three keys and a small bottle opener.', category: 'Keys', location: 'Student Center', date: '2026-11-04' },
    { type: 'lost', title: 'Student ID card', description: 'Name starts with J.', category: 'ID/Cards', location: 'Science Building', date: '2026-11-02' },
    { type: 'found', title: 'Grey hoodie', description: 'Size medium, left on a bench.', category: 'Clothing', location: 'Quad', date: '2026-11-05' },
    { type: 'lost', title: 'Phone charger (USB-C)', description: 'White, 6 ft cable.', category: 'Electronics', location: 'Computer Lab', date: '2026-11-06' },
    { type: 'found', title: 'Navy backpack', description: 'Has a laptop sleeve and a calculator inside.', category: 'Bags', location: 'Gym', date: '2026-11-06' },
  ];
  samples.forEach((post) => store.createPost(post));

  // one already-returned item so the "resolved" state is visible in the demo
  const returned = store.createPost({ type: 'lost', title: 'Prescription glasses', description: 'Black frames in a red case.', category: 'Other', location: 'Cafeteria', date: '2026-10-30' });
  store.resolveByToken(returned.edit_token);

  console.log(`Added ${samples.length + 1} sample posts.`);
}
