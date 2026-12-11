import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ServiceUnavailableException } from '@nestjs/common';

import { HealthService } from './health.service.js';
import { DatabaseService } from '../database/database.service.js';

describe('HealthService', () => {
  let service: HealthService;

  const databaseServiceMock = {
    $queryRaw: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HealthService,
        {
          provide: DatabaseService,
          useValue: databaseServiceMock,
        },
      ],
    }).compile();

    service = module.get<HealthService>(HealthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return healthy status when database is connected', async () => {
    databaseServiceMock.$queryRaw.mockResolvedValue([{ '?column?': 1 }]);

    const result = await service.checkHealth();

    expect(databaseServiceMock.$queryRaw).toHaveBeenCalledOnce();

    expect(result.status).toBe('ok');
    expect(result.service).toBe('devpilot-api');
    expect(result.database).toBe('connected');
    expect(new Date(result.timestamp).toISOString()).toBe(result.timestamp);
  });

  it('should throw ServiceUnavailableException when database query fails', async () => {
    databaseServiceMock.$queryRaw.mockRejectedValue(
      new Error('Database connection failed'),
    );

    await expect(service.checkHealth()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );

    await expect(service.checkHealth()).rejects.toMatchObject({
      response: expect.objectContaining({
        status: 'error',
        service: 'devpilot-api',
        database: 'disconnected',
      }),
      status: 503,
    });
  });
});
