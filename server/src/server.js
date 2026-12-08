import app from './app.js';
import env from './config/env.js';
import { connectDB } from './config/db.js';

async function startServer() {
  await connectDB();
  console.log('Connected to MongoDB');

  app.listen(env.port, () => {
    console.log(`EventDesk API listening on port ${env.port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

