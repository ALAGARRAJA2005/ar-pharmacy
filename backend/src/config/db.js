const dns = require('dns');
const mongoose = require('mongoose');

async function connectDB(uri) {
  const mongoUri = uri || process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('MONGODB_URI is not configured in environment variables');
  }

  mongoose.set('strictQuery', true);
  // Force IPv4 so MongoDB Atlas 0.0.0.0/0 IP Access List works reliably on mobile hotspots with IPv6
  const options = { serverSelectionTimeoutMS: 10000, family: 4 };

  try {
    await mongoose.connect(mongoUri, options);
  } catch (err) {
    if (err.syscall === 'querySrv') {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      await mongoose.connect(mongoUri, options);
    } else {
      throw err;
    }
  }

  return mongoose.connection;
}

module.exports = { connectDB };
