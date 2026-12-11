import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { HealthController } from './health.controller.js';
import { HealthService } from './health.service.js';

describe('HealthController', () => {
  let controller: HealthController;

  const healthServiceMock = {
    checkHealth: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: HealthService,
          useValue: healthServiceMock,
        },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should return health status from HealthService', async () => {
    const expectedResponse = {
      status: 'ok' as const,
      service: 'devpilot-api',
      database: 'connected' as const,
      timestamp: '2026-12-09T10:00:00.000Z',
    };

    healthServiceMock.checkHealth.mockResolvedValue(expectedResponse);

    await expect(controller.checkHealth()).resolves.toEqual(expectedResponse);

    expect(healthServiceMock.checkHealth).toHaveBeenCalledOnce();
  });
});
