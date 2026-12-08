import { describe, expect, it, vi } from 'vitest';
import { UserCache } from '../../src/cache/user-cache.js';

describe('UserCache', () => {
  it('stores public users under the cache key with the configured TTL', async () => {
    const redis = {
      get: vi.fn(),
      set: vi.fn(),
      del: vi.fn(),
    };
    const cache = new UserCache(redis, { ttlSeconds: 30 });
    const user = { id: 'u1', firstName: 'Sita' };

    await cache.set(user);

    expect(redis.set).toHaveBeenCalledWith(
      'cache:user:u1',
      JSON.stringify(user),
      'EX',
      30,
    );
  });

  it('returns parsed cache values and invalidates only the user key', async () => {
    const redis = {
      get: vi.fn().mockResolvedValue('{"id":"u1"}'),
      set: vi.fn(),
      del: vi.fn(),
    };
    const cache = new UserCache(redis);

    await expect(cache.get('u1')).resolves.toEqual({ id: 'u1' });
    await cache.invalidate('u1');

    expect(redis.del).toHaveBeenCalledWith('cache:user:u1');
  });
});
