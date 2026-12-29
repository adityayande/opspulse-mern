import dotenv from 'dotenv';
import crypto from 'node:crypto';

dotenv.config();

const cliMemoryFlag = process.argv.includes('--memory');
const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';
const useMemoryDb = cliMemoryFlag || process.env.USE_MEMORY_DB === 'true';

let jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  if (isProduction) {
    throw new Error('JWT_SECRET environment variable must be set in production.');
  }
  // Ephemeral random secret for local development / demo runs when .env is not configured
  jwtSecret = crypto.randomBytes(32).toString('hex');
  console.warn('[env] JWT_SECRET not set; using an ephemeral secret for this session.');
}

export const env = {
  nodeEnv,
  isProduction,
  isTest: nodeEnv === 'test',
  port: Number(process.env.PORT) || 5000,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/opspulse',
  useMemoryDb,
  seedOnBoot: useMemoryDb || process.env.SEED_ON_BOOT === 'true',
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
};
