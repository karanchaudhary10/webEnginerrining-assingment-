import { pageLinks } from "../utils/query.js";

// Dependency Injection: the controller RECEIVES its service instead of creating it.
// It no longer imports UsersService or UsersRepository at all.
export class UsersController {
  constructor(usersQueryService, usersCommandService = usersQueryService, eventStore) {
    this.queries = usersQueryService;
    this.commands = usersCommandService;
    this.events = eventStore;
  }

  list = async (req, res) => {
    const { data, meta } = await this.queries.list(req.query);
    res.json({ data, meta, links: pageLinks(req, meta) });
  };

  getById = async (req, res) => {
    const user = await this.queries.getById(req.params.id);

    res.setHeader("X-Cache", user?._cache ?? "MISS");

    const { _cache, ...body } = user;

    res.json({ data: body });
  };

  getMe = async (req, res) => {
    const user = await this.queries.getById(req.user.id);
    res.setHeader("X-Cache", user?._cache ?? "MISS");
    const { _cache, ...body } = user;
    res.json({ data: body });
  };

  create = async (req, res) => {
    const user = await this.commands.create(req.body);
    res.status(201).location(`${req.baseUrl}/${user.id}`).json({ data: user });
  };

  update = async (req, res) => {
    res.json({ data: await this.commands.update(req.params.id, req.body) });
  };

  // Admin only (RBAC): PATCH /users/:id/role  { "role": "admin" }
  changeRole = async (req, res) => {
    res.json({
      data: await this.commands.changeRole(req.params.id, req.body.role),
    });
  };

  remove = async (req, res) => {
    await this.commands.remove(req.params.id);
    res.status(204).end();
  };

  getEvents = async (req, res) => {
    const events = await this.events.listForAggregate(req.params.id);
    res.json({ data: events });
  };
}
