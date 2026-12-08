import { Controller, Get, Query, Param, ParseIntPipe } from '@nestjs/common';
import { GithubService } from './github.service.js';
import { ListGithubRepositoriesDto } from './dto/list-github-repositories.dto.js';
import { ListGithubIssuesDto } from './dto/list-github-issues.dto.js';

@Controller('github')
export class GithubController {
  constructor(private readonly githubService: GithubService) {}

  @Get('me')
  getAuthenticatedUser() {
    return this.githubService.getAuthenticatedUser();
  }

  @Get('repositories')
  getRepositories(@Query() query: ListGithubRepositoriesDto) {
    return this.githubService.getRepositories(query);
  }

  @Get('repositories/:owner/:repo')
  getRepositoryDetails(
    @Param('owner') owner: string,
    @Param('repo') repo: string,
  ) {
    return this.githubService.getRepositoryDetails(owner, repo);
  }

  @Get('repositories/:owner/:repo/branches')
  getRepositoryBranches(
    @Param('owner') owner: string,
    @Param('repo') repo: string,
  ) {
    return this.githubService.getRepositoryBranches(owner, repo);
  }

  @Get('repositories/:owner/:repo/tree')
  getRepositoryTree(
    @Param('owner') owner: string,
    @Param('repo') repo: string,
    @Query('branch') branch?: string,
  ) {
    return this.githubService.getRepositoryTree(owner, repo, branch);
  }

  @Get('repositories/:owner/:repo/issues')
  getRepositoryIssues(
    @Param('owner') owner: string,
    @Param('repo') repo: string,
    @Query() query: ListGithubIssuesDto,
  ) {
    return this.githubService.getRepositoryIssues(owner, repo, query);
  }

  @Get('repositories/:owner/:repo/issues/:issueNumber')
  getRepositoryIssue(
    @Param('owner') owner: string,
    @Param('repo') repo: string,
    @Param('issueNumber', ParseIntPipe) issueNumber: number,
  ) {
    return this.githubService.getRepositoryIssue(owner, repo, issueNumber);
  }

  @Get('repositories/:owner/:repo/issues/:issueNumber/comments')
  getRepositoryIssueComments(
    @Param('owner') owner: string,
    @Param('repo') repo: string,
    @Param('issueNumber', ParseIntPipe) issueNumber: number,
  ) {
    return this.githubService.getRepositoryIssueComments(
      owner,
      repo,
      issueNumber,
    );
  }
}
