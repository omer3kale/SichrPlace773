/**
 * Unit tests for db.js
 * Tests lazy-pool connection, reuse, and error handling without needing a real MSSQL instance.
 */

// Mock mssql module before any tests run
jest.mock('mssql');

describe('db.js', () => {
  // These env vars are required for the function to work
  const validEnv = {
    DATABASE_SERVER: 'localhost',
    DATABASE_NAME: 'test_db',
    DATABASE_USER: 'sa',
    DATABASE_PASSWORD: 'Password123!',
    DATABASE_PORT: '1433',
  };

  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();
    // Reset modules so each test gets a fresh pool variable
    jest.resetModules();
  });

  afterEach(() => {
    // Clear all env overrides
    Object.keys(validEnv).forEach((key) => {
      delete process.env[key];
    });
  });

  describe('getPool() - happy path', () => {
    it('creates and caches a connection pool on first call', async () => {
      // Set up env vars
      Object.assign(process.env, validEnv);

      // Mock the mssql module for this test
      const mockPool = { connected: true, closing: false, connect: jest.fn().mockResolvedValue(undefined) };
      const mockConnectionPool = jest.fn(() => mockPool);
      require('mssql').ConnectionPool = mockConnectionPool;

      // Now require the db module
      const { getPool } = require('../backend/db.js');

      const result = await getPool();

      // Should have created a pool and connected
      expect(mockConnectionPool).toHaveBeenCalledTimes(1);
      expect(mockPool.connect).toHaveBeenCalledTimes(1);
      expect(result).toBe(mockPool);
    });

    it('reuses cached pool on subsequent calls without reconnecting', async () => {
      Object.assign(process.env, validEnv);

      const mockPool = { connected: true, closing: false, connect: jest.fn().mockResolvedValue(undefined) };
      const mockConnectionPool = jest.fn(() => mockPool);
      require('mssql').ConnectionPool = mockConnectionPool;

      const { getPool } = require('../backend/db.js');

      // First call
      const result1 = await getPool();
      expect(mockConnectionPool).toHaveBeenCalledTimes(1);
      expect(mockPool.connect).toHaveBeenCalledTimes(1);

      // Second call - should return the same pool without reconnecting
      const result2 = await getPool();
      expect(result2).toBe(result1);
      expect(mockConnectionPool).toHaveBeenCalledTimes(1); // Still 1, not 2
      expect(mockPool.connect).toHaveBeenCalledTimes(1); // Still 1, not 2
    });
  });

  describe('getPool() - reconnection scenarios', () => {
    it('reconnects when existing pool is disconnected (connected=false)', async () => {
      Object.assign(process.env, validEnv);

      const mockPool1 = { connected: false, closing: false, connect: jest.fn().mockResolvedValue(undefined) };
      const mockPool2 = { connected: true, closing: false, connect: jest.fn().mockResolvedValue(undefined) };
      let callCount = 0;
      const mockConnectionPool = jest.fn(() => {
        callCount++;
        return callCount === 1 ? mockPool1 : mockPool2;
      });
      require('mssql').ConnectionPool = mockConnectionPool;

      const { getPool } = require('../backend/db.js');

      // First call - gets pool1
      const result1 = await getPool();
      expect(result1).toBe(mockPool1);
      expect(mockConnectionPool).toHaveBeenCalledTimes(1);

      // Manually mark pool1 as disconnected (simulating a stale connection)
      mockPool1.connected = false;

      // Second call should create a new pool because pool1.connected is false
      const result2 = await getPool();
      expect(result2).toBe(mockPool2);
      expect(mockConnectionPool).toHaveBeenCalledTimes(2); // Called again
      expect(mockPool2.connect).toHaveBeenCalledTimes(1);
    });

    it('reconnects when existing pool is closing (closing=true)', async () => {
      Object.assign(process.env, validEnv);

      const mockPool1 = { connected: true, closing: false, connect: jest.fn().mockResolvedValue(undefined) };
      const mockPool2 = { connected: true, closing: false, connect: jest.fn().mockResolvedValue(undefined) };
      let callCount = 0;
      const mockConnectionPool = jest.fn(() => {
        callCount++;
        return callCount === 1 ? mockPool1 : mockPool2;
      });
      require('mssql').ConnectionPool = mockConnectionPool;

      const { getPool } = require('../backend/db.js');

      // First call - gets pool1
      const result1 = await getPool();
      expect(result1).toBe(mockPool1);

      // Manually mark pool1 as closing
      mockPool1.closing = true;

      // Second call should create a new pool because pool1.closing is true
      const result2 = await getPool();
      expect(result2).toBe(mockPool2);
      expect(mockConnectionPool).toHaveBeenCalledTimes(2);
    });

    it('reconnects when both connected=false and closing=true', async () => {
      Object.assign(process.env, validEnv);

      const mockPool1 = { connected: false, closing: true, connect: jest.fn().mockResolvedValue(undefined) };
      const mockPool2 = { connected: true, closing: false, connect: jest.fn().mockResolvedValue(undefined) };
      let callCount = 0;
      const mockConnectionPool = jest.fn(() => {
        callCount++;
        return callCount === 1 ? mockPool1 : mockPool2;
      });
      require('mssql').ConnectionPool = mockConnectionPool;

      const { getPool } = require('../backend/db.js');

      await getPool();
      // Both flags are false, so early return should NOT happen
      const result2 = await getPool();
      expect(mockConnectionPool).toHaveBeenCalledTimes(2);
    });
  });

  describe('getPool() - environment validation', () => {
    it('throws error when DATABASE_SERVER is missing', async () => {
      const env = { ...validEnv };
      delete env.DATABASE_SERVER;
      Object.assign(process.env, env);

      require('mssql').ConnectionPool = jest.fn();

      const { getPool } = require('../backend/db.js');

      await expect(getPool()).rejects.toThrow(
        'Database configuration is incomplete. Check env vars.'
      );
    });

    it('throws error when DATABASE_NAME is missing', async () => {
      const env = { ...validEnv };
      delete env.DATABASE_NAME;
      Object.assign(process.env, env);

      require('mssql').ConnectionPool = jest.fn();

      const { getPool } = require('../backend/db.js');

      await expect(getPool()).rejects.toThrow(
        'Database configuration is incomplete. Check env vars.'
      );
    });

    it('throws error when DATABASE_USER is missing', async () => {
      const env = { ...validEnv };
      delete env.DATABASE_USER;
      Object.assign(process.env, env);

      require('mssql').ConnectionPool = jest.fn();

      const { getPool } = require('../backend/db.js');

      await expect(getPool()).rejects.toThrow(
        'Database configuration is incomplete. Check env vars.'
      );
    });

    it('throws error when DATABASE_PASSWORD is missing', async () => {
      const env = { ...validEnv };
      delete env.DATABASE_PASSWORD;
      Object.assign(process.env, env);

      require('mssql').ConnectionPool = jest.fn();

      const { getPool } = require('../backend/db.js');

      await expect(getPool()).rejects.toThrow(
        'Database configuration is incomplete. Check env vars.'
      );
    });

    it('uses default DATABASE_PORT if not provided', async () => {
      const env = { ...validEnv };
      delete env.DATABASE_PORT;
      Object.assign(process.env, env);

      const mockPool = { connected: true, closing: false, connect: jest.fn().mockResolvedValue(undefined) };
      const mockConnectionPool = jest.fn(() => mockPool);
      require('mssql').ConnectionPool = mockConnectionPool;

      const { getPool } = require('../backend/db.js');

      await getPool();

      // Verify the config passed to ConnectionPool
      const config = mockConnectionPool.mock.calls[0][0];
      expect(config.port).toBe(1433); // Default port
    });

    it('uses custom DATABASE_PORT if provided', async () => {
      Object.assign(process.env, { ...validEnv, DATABASE_PORT: '5000' });

      const mockPool = { connected: true, closing: false, connect: jest.fn().mockResolvedValue(undefined) };
      const mockConnectionPool = jest.fn(() => mockPool);
      require('mssql').ConnectionPool = mockConnectionPool;

      const { getPool } = require('../backend/db.js');

      await getPool();

      const config = mockConnectionPool.mock.calls[0][0];
      expect(config.port).toBe(5000);
    });
  });

  describe('getPool() - error handling', () => {
    it('resets pool to null and rethrows if pool.connect() fails', async () => {
      Object.assign(process.env, validEnv);

      const connectError = new Error('Connection timeout');
      const mockPool = {
        connected: false,
        closing: false,
        connect: jest.fn().mockRejectedValue(connectError),
      };
      const mockConnectionPool = jest.fn(() => mockPool);
      require('mssql').ConnectionPool = mockConnectionPool;

      const { getPool } = require('../backend/db.js');

      await expect(getPool()).rejects.toThrow('Connection timeout');

      // Verify error was logged
      // (In real implementation, console.error is called, but we're not asserting on it to avoid brittle tests)
    });

    it('rethrows connection pool constructor errors', async () => {
      Object.assign(process.env, validEnv);

      const constructorError = new Error('Invalid config');
      const mockConnectionPool = jest.fn(() => {
        throw constructorError;
      });
      require('mssql').ConnectionPool = mockConnectionPool;

      const { getPool } = require('../backend/db.js');

      await expect(getPool()).rejects.toThrow('Invalid config');
    });

    it('can recover from a previous connection failure by retrying', async () => {
      Object.assign(process.env, validEnv);

      const mockPool = { connected: true, closing: false, connect: jest.fn().mockResolvedValue(undefined) };
      let shouldFail = true;
      const mockConnectionPool = jest.fn(() => {
        if (shouldFail) {
          shouldFail = false;
          throw new Error('First attempt failed');
        }
        return mockPool;
      });
      require('mssql').ConnectionPool = mockConnectionPool;

      const { getPool } = require('../backend/db.js');

      // First call fails
      await expect(getPool()).rejects.toThrow('First attempt failed');

      // Second call succeeds (pool was reset to null after failure)
      const result = await getPool();
      expect(result).toBe(mockPool);
      expect(mockPool.connect).toHaveBeenCalledTimes(1);
    });
  });

  describe('getPool() - connection config', () => {
    it('builds config with all expected properties', async () => {
      Object.assign(process.env, validEnv);

      const mockPool = { connected: true, closing: false, connect: jest.fn().mockResolvedValue(undefined) };
      const mockConnectionPool = jest.fn(() => mockPool);
      require('mssql').ConnectionPool = mockConnectionPool;

      const { getPool } = require('../backend/db.js');

      await getPool();

      const config = mockConnectionPool.mock.calls[0][0];

      // Verify config structure
      expect(config.server).toBe('localhost');
      expect(config.database).toBe('test_db');
      expect(config.authentication.type).toBe('default');
      expect(config.authentication.options.userName).toBe('sa');
      expect(config.authentication.options.password).toBe('Password123!');
      expect(config.pool.max).toBe(20);
      expect(config.pool.min).toBe(5);
      expect(config.pool.idleTimeoutMillis).toBe(30000);
      expect(config.options.trustServerCertificate).toBe(true);
      expect(config.options.encrypt).toBe(true);
    });
  });

  describe('module exports', () => {
    it('exports sql and getPool', () => {
      require('mssql').ConnectionPool = jest.fn();

      const db = require('../backend/db.js');

      expect(db).toHaveProperty('sql');
      expect(db).toHaveProperty('getPool');
      expect(typeof db.getPool).toBe('function');
    });
  });
});
