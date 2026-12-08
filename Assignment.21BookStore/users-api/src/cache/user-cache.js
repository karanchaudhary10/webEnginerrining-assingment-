const key = (id) => `cache:user:${id}`;

export class UserCache {
  constructor(redis, { ttlSeconds = 60 } = {}) {
    this.redis = redis;
    this.ttlSeconds = ttlSeconds;
  }

  async get(id) {
    const raw = await this.redis.get(key(id));
    return raw ? JSON.parse(raw) : null;
  }

  async set(user) {
    if (!user?.id) return;
    await this.redis.set(key(user.id), JSON.stringify(user), 'EX', this.ttlSeconds);
  }

  async invalidate(id) {
    await this.redis.del(key(id));
  }
}
