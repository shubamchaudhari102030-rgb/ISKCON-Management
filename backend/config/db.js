import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDatabase(uriOverride) {
  const uri = uriOverride || env.mongodbUri;
  if (!uri) {
    throw new Error(
      'MongoDB connection URI is missing. Set MONGODB_URI in backend/.env.'
    );
  }

  mongoose.set('strictQuery', true);

  await mongoose.connect(uri, {
    autoIndex: true,
    serverSelectionTimeoutMS: 10000,
  });

  return mongoose.connection;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
