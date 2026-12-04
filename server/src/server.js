import 'dotenv/config';
import app from './app.js';
import connectDB from './config/db.js';

const PORT = process.env.PORT || 5000;

try {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`API server listening at http://localhost:${PORT}`);
  });
} catch (error) {
  console.error('Unable to start server:', error.message);

  if (error.reason?.servers) {
    for (const [address, server] of error.reason.servers) {
      console.log('Server:', address);
      console.log('Server error:', server.error?.message);
    }
  }
}