import { seedDatabase } from './seedData.js';

seedDatabase({ reset: true }).catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
