import mongoose from 'mongoose';
import { env } from './env.js';

let listenersAttached = false;

function attachConnectionListeners() {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('error', (err) => {
    if (!env.isTest) {
      console.error('[MongoDB] Connection error:', err?.message || err);
    }
  });

  mongoose.connection.on('disconnected', () => {
    if (!env.isTest) {
      console.warn('[MongoDB] Disconnected from database.');
    }
  });

  mongoose.connection.on('reconnected', () => {
    if (!env.isTest) {
      console.log('[MongoDB] Reconnected to database.');
    }
  });
}

export async function connectDatabase(uriOverride) {
  const uri = uriOverride || env.mongodbUri;
  if (!uri) {
    throw new Error(
      'MongoDB connection URI is missing. Set MONGODB_URI in backend/.env.'
    );
  }

  mongoose.set('strictQuery', true);
  attachConnectionListeners();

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
