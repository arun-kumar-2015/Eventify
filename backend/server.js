require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const { ensureDefaultAdmin } = require('./utils/seed');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();
    await ensureDefaultAdmin();

    app.listen(PORT, () => {
      console.log(`Eventify backend running on port ${PORT} (${process.env.NODE_ENV || 'development'})`);
    });
  } catch (error) {
    console.error('Failed to start Eventify server:', error.message);
    process.exit(1);
  }
};

startServer();
