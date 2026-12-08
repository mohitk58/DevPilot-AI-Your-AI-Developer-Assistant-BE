import { Injectable, ServiceUnavailableException } from '@nestjs/common';

import { DatabaseService } from '../database/database.service.js';

export interface HealthResponse {
  status: 'ok';
  service: string;
  database: 'connected';
  timestamp: string;
}

@Injectable()
export class HealthService {
  constructor(private readonly databaseService: DatabaseService) {}

  async checkHealth(): Promise<HealthResponse> {
    try {
      await this.databaseService.$queryRaw`SELECT 1`;

      return {
        status: 'ok',
        service: 'devpilot-api',
        database: 'connected',
        timestamp: new Date().toISOString(),
      };
    } catch {
      throw new ServiceUnavailableException({
        status: 'error',
        service: 'devpilot-api',
        database: 'disconnected',
        timestamp: new Date().toISOString(),
      });
    }
  }
}
