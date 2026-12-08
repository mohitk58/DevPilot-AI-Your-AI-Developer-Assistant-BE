import { ApiProperty } from '@nestjs/swagger';
import { AgentRunStatus } from '../../generated/prisma/client.js';
import type { Prisma } from '../../generated/prisma/client.js';
import {
  IsEnum,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class UpdateAgentRunStatusDto {
  @ApiProperty({
    enum: AgentRunStatus,
    example: AgentRunStatus.PROCESSING,
  })
  @IsEnum(AgentRunStatus)
  status!: AgentRunStatus;

  @ApiProperty({
    example: {
      summary: 'Authentication implementation requirements',
      tasks: ['Create auth module', 'Implement JWT'],
    },
    required: false,
  })
  @IsOptional()
  @IsObject()
  result?: Prisma.InputJsonObject;

  @ApiProperty({
    example: 'Unable to access repository',
    required: false,
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(10000)
  error?: string;
}
