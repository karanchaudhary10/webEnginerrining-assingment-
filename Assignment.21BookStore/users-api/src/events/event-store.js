export class EventStore {
  constructor(prisma) {
    this.prisma = prisma;
  }

  append({ type, aggregateId, payload }) {
    return this.prisma.domainEvent.create({
      data: { type, aggregateId, payload },
    });
  }

  listForAggregate(aggregateId, { take = 50 } = {}) {
    return this.prisma.domainEvent.findMany({
      where: { aggregateId },
      orderBy: { createdAt: 'asc' },
      take,
    });
  }
}