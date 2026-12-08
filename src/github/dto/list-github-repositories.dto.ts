import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

export class ListGithubRepositoriesDto {
  @ApiPropertyOptional({ example: 1, default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @ApiPropertyOptional({
    example: 10,
    default: 10,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 10;

  @ApiPropertyOptional({
    enum: ['created', 'updated', 'pushed', 'full_name'],
    default: 'updated',
  })
  @IsOptional()
  @IsIn(['created', 'updated', 'pushed', 'full_name'])
  sort: 'created' | 'updated' | 'pushed' | 'full_name' = 'updated';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  direction: 'asc' | 'desc' = 'desc';

  @ApiPropertyOptional({
    enum: ['all', 'public', 'private'],
    default: 'all',
  })
  @IsOptional()
  @IsIn(['all', 'public', 'private'])
  visibility: 'all' | 'public' | 'private' = 'all';

  @ApiPropertyOptional({
    enum: ['all', 'owner', 'member'],
    default: 'all',
  })
  @IsOptional()
  @IsIn(['all', 'owner', 'member'])
  type: 'all' | 'owner' | 'member' = 'all';
}
