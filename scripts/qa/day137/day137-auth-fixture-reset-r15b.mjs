export async function restoreSessionFixture(redis, fixture, now = Date.now()) {
  const session = JSON.parse(fixture.value);
  const ttl = Date.parse(session.expiresAt) - now;
  if (!(ttl > 0) || fixture.key !== `auth:session:${session.id}`) throw new Error('SESSION_FIXTURE_EXPIRED_OR_KEY_MISMATCH');
  await redis.set(fixture.key, fixture.value, 'PX', ttl);
  const index = `auth:user-sessions:${session.userId}`;
  await redis.zadd(index, Date.parse(session.createdAt), session.id);
  await redis.pexpire(index, ttl);
}
