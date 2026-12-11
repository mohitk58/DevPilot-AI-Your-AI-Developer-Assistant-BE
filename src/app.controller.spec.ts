import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

describe('AppController', () => {
  let controller: AppController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        {
          provide: AppService,
          useValue: {
            getHello: vi.fn().mockReturnValue('Hello Mohit!'),
          },
        },
      ],
    }).compile();

    controller = module.get<AppController>(AppController);
  });

  it('should return the greeting from AppService', () => {
    expect(controller.getHello()).toBe('Hello Mohit!');
  });
});
