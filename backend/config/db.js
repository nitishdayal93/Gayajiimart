import mongoose from 'mongoose';
import dns from 'dns';

// Fix Node.js DNS SRV lookup ECONNREFUSED error on Windows / local ISPs
try {
  dns.setDefaultResultOrder('ipv4first');
  dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
} catch (err) {
  console.log('DNS setServers notice:', err.message);
}

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      maxPoolSize: process.env.MONGO_MAX_POOL_SIZE ? parseInt(process.env.MONGO_MAX_POOL_SIZE) : 50,
      minPoolSize: process.env.MONGO_MIN_POOL_SIZE ? parseInt(process.env.MONGO_MIN_POOL_SIZE) : 5,
      serverSelectionTimeoutMS: process.env.MONGO_SERVER_SELECTION_TIMEOUT_MS ? parseInt(process.env.MONGO_SERVER_SELECTION_TIMEOUT_MS) : 5000,
      socketTimeoutMS: process.env.MONGO_SOCKET_TIMEOUT_MS ? parseInt(process.env.MONGO_SOCKET_TIMEOUT_MS) : 45000,
      connectTimeoutMS: process.env.MONGO_CONNECT_TIMEOUT_MS ? parseInt(process.env.MONGO_CONNECT_TIMEOUT_MS) : 10000,
    });
    console.log(`MongoDB connected successfully: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB connection failed: ${error.message}`);
    // Retry connection after 5 seconds instead of crashing the process
    setTimeout(connectDB, 5000);
  }
};

export default connectDB;

