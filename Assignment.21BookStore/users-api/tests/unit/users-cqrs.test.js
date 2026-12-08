import { describe, expect, it, vi } from 'vitest';
import { UsersCommandService } from '../../src/cqrs/users-command.service.js';
import { UsersQueryService } from '../../src/cqrs/users-query.service.js';

describe('UsersQueryService', () => {
  it('loads a miss, strips the password hash, and caches the public user', async () => {
    const user = { id: 'u1', firstName: 'Sita', passwordHash: 'secret' };
    const users = { findById: vi.fn().mockResolvedValue(user) };
    const cache = { get: vi.fn().mockResolvedValue(null), set: vi.fn() };
    const usersService = { list: vi.fn() };
    const queries = new UsersQueryService(users, cache, usersService);

    await expect(queries.getById('u1')).resolves.toEqual({
      id: 'u1',
      firstName: 'Sita',
      _cache: 'MISS',
    });

    expect(cache.set).toHaveBeenCalledWith({ id: 'u1', firstName: 'Sita' });
    expect(cache.set.mock.calls[0][0]).not.toHaveProperty('passwordHash');
  });

  it('returns cache hits without querying the repository', async () => {
    const users = { findById: vi.fn() };
    const cache = {
      get: vi.fn().mockResolvedValue({ id: 'u1', firstName: 'Sita' }),
      set: vi.fn(),
    };
    const queries = new UsersQueryService(users, cache, { list: vi.fn() });

    await expect(queries.getById('u1')).resolves.toEqual({
      id: 'u1',
      firstName: 'Sita',
      _cache: 'HIT',
    });
    expect(users.findById).not.toHaveBeenCalled();
  });
});

describe('UsersCommandService', () => {
  function makeCommands(users) {
    const events = { append: vi.fn().mockResolvedValue(undefined) };
    const cache = { invalidate: vi.fn().mockResolvedValue(undefined) };
    return {
      commands: new UsersCommandService(users, events, cache),
      events,
      cache,
    };
  }

  it('records a successful create before invalidating and never records the password', async () => {
    const user = { id: 'u1', firstName: 'Sita' };
    const { commands, events, cache } = makeCommands({
      create: vi.fn().mockResolvedValue(user),
    });

    await expect(commands.create({ firstName: 'Sita', password: 'secret' }))
      .resolves.toEqual(user);

    expect(events.append).toHaveBeenCalledWith({
      type: 'UserRegistered',
      aggregateId: 'u1',
      payload: { fields: ['firstName'] },
    });
    expect(events.append.mock.invocationCallOrder[0])
      .toBeLessThan(cache.invalidate.mock.invocationCallOrder[0]);
  });

  it('records and invalidates after successful updates', async () => {
    const user = { id: 'u1', firstName: 'Sita' };
    const users = { update: vi.fn().mockResolvedValue(user) };
    const { commands, events, cache } = makeCommands(users);

    await expect(commands.update('u1', { firstName: 'Sita' })).resolves.toEqual(user);

    expect(users.update).toHaveBeenCalledBefore(events.append);
    expect(events.append).toHaveBeenCalledBefore(cache.invalidate);
    expect(events.append).toHaveBeenCalledWith({
      type: 'UserUpdated',
      aggregateId: 'u1',
      payload: { changes: ['firstName'] },
    });
  });

  it('records role and password changes through their command methods', async () => {
    const users = {
      changeRole: vi.fn().mockResolvedValue({ id: 'u1', role: 'admin' }),
      changePassword: vi.fn().mockResolvedValue(undefined),
    };
    const { commands, events } = makeCommands(users);

    await commands.changeRole('u1', 'admin');
    await commands.changePassword('u1', 'old', 'new');

    expect(events.append).toHaveBeenNthCalledWith(1, {
      type: 'UserRoleChanged',
      aggregateId: 'u1',
      payload: { role: 'admin' },
    });
    expect(events.append).toHaveBeenNthCalledWith(2, {
      type: 'UserPasswordChanged',
      aggregateId: 'u1',
      payload: {},
    });
  });
});
