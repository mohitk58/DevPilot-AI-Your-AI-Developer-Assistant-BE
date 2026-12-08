import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
} from 'class-validator';

export class AnalyzeIssueDto {
  @ApiProperty({
    example: 'https://github.com/octocat/Hello-World',
    description: 'HTTPS URL of a GitHub repository',
  })
  @IsUrl({
    protocols: ['https'],
    require_protocol: true,
  })
  @Matches(
    /^https:\/\/github\.com\/[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38})\/(?!\.{1,2}(?:\/|$))[a-zA-Z0-9._-]+(?:\.git)?\/?$/i,
    {
      message:
        'repositoryUrl must be a valid GitHub repository URL containing an owner and repository name',
    },
  )
  @IsNotEmpty()
  repositoryUrl!: string;

  @ApiProperty({
    example: 'Add authentication',
    description: 'GitHub issue title',
    maxLength: 200,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  issueTitle!: string;

  @ApiProperty({
    example: 'Implement JWT authentication with refresh token rotation.',
    description: 'Detailed GitHub issue description',
    maxLength: 10000,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(10000)
  issueDescription!: string;
}
