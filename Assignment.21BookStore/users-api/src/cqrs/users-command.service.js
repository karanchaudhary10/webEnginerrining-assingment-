export class UsersCommandService {
  constructor(usersService, eventStore, userCache, usersRepository = usersService.users) {
    this.users = usersService;
    this.events = eventStore;
    this.cache = userCache;
    this.repository = usersRepository;
  }

  async create(data, options) {
    const user = await this.users.create(data, options);
    await this.#record('UserRegistered', user.id, {
      fields: Object.keys(data).filter((field) => field !== 'password'),
    });
    return user;
  }

  async update(id, changes) {
    const user = await this.users.update(id, changes);
    await this.#record('UserUpdated', id, { changes: Object.keys(changes) });
    return user;
  }

  async changeRole(id, role) {
    const user = await this.users.changeRole(id, role);
    await this.#record('UserRoleChanged', id, { role });
    return user;
  }

  async changePassword(id, currentPassword, newPassword) {
    await this.users.changePassword(id, currentPassword, newPassword);
    await this.#record('UserPasswordChanged', id);
  }

  async setAvatar(id, avatar) {
    const user = await this.users.setAvatar(id, avatar);
    await this.#record('UserAvatarChanged', id);
    return user;
  }

  async findOrCreateFromGithub(profile) {
    const existing = await this.repository.findByGithubId(profile.githubId);
    const existingByEmail = existing
      ? null
      : await this.repository.findByEmail(profile.email);
    const user = await this.users.findOrCreateFromGithub(profile);

    if (existing) return user;

    await this.#record(
      existingByEmail ? 'UserGithubLinked' : 'UserRegistered',
      user.id,
      {
        fields: existingByEmail
          ? ['githubId']
          : ['firstName', 'lastName', 'email', 'githubId'],
      },
    );
    return user;
  }

  async remove(id) {
    await this.users.remove(id);
    await this.#record('UserDeleted', id);
  }

  async #record(type, aggregateId, payload = {}) {
    await this.events.append({ type, aggregateId, payload });
    await this.cache.invalidate(aggregateId);
  }
}
