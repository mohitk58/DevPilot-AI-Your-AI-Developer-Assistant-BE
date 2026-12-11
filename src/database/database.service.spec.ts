import { beforeEach, describe, expect, it, vi } from 'vitest';

const prismaClientMock = vi.hoisted(() => ({
  connect: vi.fn().mockResolvedValue(undefined),
  disconnect: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@prisma/adapter-pg', () => ({
  PrismaPg: class {
    constructor(_config: { connectionString: string }) {}
  },
}));

vi.mock('../generated/prisma/client.js', () => ({
  PrismaClient: class {
    $connect = prismaClientMock.connect;
    $disconnect = prismaClientMock.disconnect;
  },
}));

import { DatabaseService } from './database.service.js';

describe('DatabaseService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test_db';
  });

  it('should be defined', () => {
    const service = new DatabaseService();

    expect(service).toBeDefined();
  });

  it('should connect to the database during module initialization', async () => {
    const service = new DatabaseService();

    await service.onModuleInit();

    expect(prismaClientMock.connect).toHaveBeenCalledOnce();
  });

  it('should disconnect from the database during module destruction', async () => {
    const service = new DatabaseService();

    await service.onModuleDestroy();

    expect(prismaClientMock.disconnect).toHaveBeenCalledOnce();
  });

  it('should throw an error when DATABASE_URL is missing', () => {
    delete process.env.DATABASE_URL;

    expect(() => new DatabaseService()).toThrow(
      'DATABASE_URL environment variable is not set.',
    );
  });
});
