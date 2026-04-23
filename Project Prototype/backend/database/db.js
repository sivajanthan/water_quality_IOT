import mongoose from 'mongoose';

mongoose.set('bufferCommands', false);

const DEFAULT_MONGODB_URI = 'mongodb+srv://iot_ajan:iot_ajan@cluster0.5bnz5so.mongodb.net/?appName=Cluster0';

export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

export const connectDB = async () => {
  const MONGODB_URI = process.env.MONGODB_URI || DEFAULT_MONGODB_URI;

  try {
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log('[MongoDB] Connected properly');
    return true;
  } catch (error) {
    console.error(`[MongoDB Error] ${error.message}`);
    console.warn('[MongoDB] Continuing without database. Historical reads/writes will be unavailable until the connection succeeds.');
    return false;
  }
};
