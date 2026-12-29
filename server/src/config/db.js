import mongoose from 'mongoose';

let memoryServer = null;
let currentMode = 'disconnected';

export async function connectDatabase({ uri, useMemoryDb = false } = {}) {
  if (mongoose.connection.readyState === 1) {
    return { mode: currentMode, uri: mongoose.connection.host };
  }

  let connectionUri = uri;

  if (useMemoryDb) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create({
      instance: { dbName: 'opspulse' },
    });
    connectionUri = memoryServer.getUri();
    currentMode = 'memory';
  } else {
    currentMode = 'mongodb';
  }

  mongoose.set('strictQuery', true);

  await mongoose.connect(connectionUri, {
    serverSelectionTimeoutMS: 8000,
  });

  return { mode: currentMode, uri: connectionUri };
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  currentMode = 'disconnected';
}

export function getDatabaseStatus() {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  return {
    state: states[mongoose.connection.readyState] || 'unknown',
    mode: currentMode,
  };
}
