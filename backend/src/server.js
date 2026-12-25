const http = require('http');
const env = require('./config/env');
const app = require('./app');
const { pool } = require('./config/db');
const { initSocket } = require('./config/socket');
const migrate = require('./database/migrate');

const server = http.createServer(app);
initSocket(server);

async function start() {
  try {
    await pool.query('SELECT 1');
    console.log('Connected to PostgreSQL successfully.');

    if (process.env.AUTO_MIGRATE !== 'false') {
      await migrate();
    }

    server.listen(env.port, () => {
      console.log(`FreshBasket server running on http://localhost:${env.port}`);
      console.log(`Socket.IO listening for real-time owner notifications.`);
    });
  } catch (err) {
    console.error('Failed to start FreshBasket server:', err.message);
    process.exit(1);
  }
}

start();
