require('dotenv').config({ quiet: true });

const required = ['MONGODB_URI', 'JWT_SECRET'];

// In tests we set these ourselves, so only enforce outside the test environment.
if (process.env.NODE_ENV !== 'test') {
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: process.env.PORT || 5000,
  // Tests always use a separate database so real data is never touched.
  mongoUri: process.env.NODE_ENV === 'test'
    ? process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/traceback_test'
    : process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET || (process.env.NODE_ENV === 'test' ? 'test-secret' : undefined),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
};
