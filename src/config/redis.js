const Redis = require('ioredis');

let redisClient;

if (process.env.NODE_ENV === 'test') {
  /**
   * Lightweight in-memory mock so tests never require a live Redis instance.
   * Only the methods actually used by the application are stubbed.
   */
  redisClient = {
    get:  async () => null,
    set:  async () => 'OK',
    del:  async () => 1,
    quit: async () => {},
    on:   () => {},
  };
} else {
  redisClient = new Redis({
    host:         process.env.REDIS_HOST || 'localhost',
    port:         parseInt(process.env.REDIS_PORT || '6379', 10),
    lazyConnect:  true,
    retryStrategy: (times) => Math.min(times * 100, 3000),
  });

  redisClient.on('connect', () => console.log('Redis connected.'));
  redisClient.on('error',   (err) => console.error('Redis error:', err.message));
}

module.exports = redisClient;
