require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

const { connectDB } = require('./config/db');
const { configureCloudinary } = require('./config/cloudinary');
const { ensureAdminUser } = require('./utils/seedAdmin');
const { createApp } = require('./app');

let dbReadyPromise = null;

function initDatabase() {
  if (!dbReadyPromise) {
    dbReadyPromise = connectDB()
      .then(async () => {
        console.log('Connected to MongoDB Atlas.');
        const admin = await ensureAdminUser();
        console.log(`Restricted admin account ready: ${admin.email}`);
      })
      .catch((err) => {
        dbReadyPromise = null;
        throw err;
      });
  }
  return dbReadyPromise;
}

async function startServer() {
  const cloudinaryReady = configureCloudinary();
  console.log(
    cloudinaryReady
      ? 'Cloudinary configured.'
      : 'Cloudinary not configured yet (set CLOUDINARY_* in .env for image uploads).'
  );

  const app = createApp({ ensureDbReady: initDatabase });
  const server = http.createServer(app);

  const io = new Server(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST', 'PATCH'],
    },
  });

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) {
        return next(new Error('Authentication token required'));
      }
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = decoded;
      return next();
    } catch {
      return next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    if (socket.user?.role === 'admin') {
      socket.join('admin');
    } else if (socket.user?.id) {
      socket.join(`user:${socket.user.id}`);
    }
  });

  app.set('io', io);

  const port = Number(process.env.PORT || 5000);
  // Bind HTTP port immediately so Render health checks pass without cold-start delay
  server.listen(port, '0.0.0.0', () => {
    console.log(`AR Pharmacy API listening on http://0.0.0.0:${port}`);
    initDatabase().catch((err) => {
      console.error('Initial MongoDB connection error:', err.message);
    });
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
