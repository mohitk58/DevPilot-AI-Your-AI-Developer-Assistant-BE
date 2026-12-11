import {
  BadGatewayException,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const octokitMock = vi.hoisted(() => ({
  users: {
    getAuthenticated: vi.fn(),
  },
  repos: {},
  issues: {},
  git: {},
}));

vi.mock('@octokit/rest', () => ({
  Octokit: class {
    users = octokitMock.users;
    repos = octokitMock.repos;
    issues = octokitMock.issues;
    git = octokitMock.git;
  },
}));

import { GithubService } from './github.service.js';

describe('GithubService', () => {
  let service: GithubService;

  beforeEach(() => {
    vi.clearAllMocks();

    const configService = {
      get: vi.fn().mockReturnValue('test-github-token'),
    } as unknown as ConfigService;

    service = new GithubService(configService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return authenticated GitHub user details', async () => {
    octokitMock.users.getAuthenticated.mockResolvedValue({
      data: {
        login: 'octocat',
        name: 'The Octocat',
        avatar_url: 'https://example.com/avatar.png',
        html_url: 'https://github.com/octocat',
      },
    });

    await expect(service.getAuthenticatedUser()).resolves.toEqual({
      login: 'octocat',
      name: 'The Octocat',
      avatarUrl: 'https://example.com/avatar.png',
      profileUrl: 'https://github.com/octocat',
    });
  });

  it('should map GitHub 401 to BadGatewayException', async () => {
    octokitMock.users.getAuthenticated.mockRejectedValue({
      status: 401,
      message: 'Bad credentials',
    });

    await expect(service.getAuthenticatedUser()).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });

  it('should map ordinary GitHub 403 to ForbiddenException', async () => {
    octokitMock.users.getAuthenticated.mockRejectedValue({
      status: 403,
      message: 'Resource not accessible',
    });

    await expect(service.getAuthenticatedUser()).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('should map primary rate limit responses to HTTP 429', async () => {
    octokitMock.users.getAuthenticated.mockRejectedValue({
      status: 403,
      response: {
        headers: {
          'x-ratelimit-remaining': '0',
        },
        data: {
          message: 'API rate limit exceeded',
        },
      },
    });

    await expect(service.getAuthenticatedUser()).rejects.toMatchObject({
      status: 429,
    });
  });

  it('should detect secondary rate limits from GitHub response messages', async () => {
    octokitMock.users.getAuthenticated.mockRejectedValue({
      status: 403,
      response: {
        headers: {},
        data: {
          message: 'You have exceeded a secondary rate limit.',
        },
      },
    });

    await expect(service.getAuthenticatedUser()).rejects.toMatchObject({
      status: 429,
    });
  });

  it('should detect rate limits using case-insensitive headers', async () => {
    octokitMock.users.getAuthenticated.mockRejectedValue({
      status: 403,
      response: {
        headers: {
          'Retry-After': '60',
        },
        data: {
          message: 'Request blocked',
        },
      },
    });

    await expect(service.getAuthenticatedUser()).rejects.toMatchObject({
      status: 429,
    });
  });

  it('should map HTTP 429 directly to rate limit exception', async () => {
    octokitMock.users.getAuthenticated.mockRejectedValue({
      status: 429,
      message: 'Too many requests',
    });

    await expect(service.getAuthenticatedUser()).rejects.toMatchObject({
      status: 429,
    });
  });

  it('should map GitHub 404 to NotFoundException', async () => {
    octokitMock.users.getAuthenticated.mockRejectedValue({
      status: 404,
      message: 'Not Found',
    });

    await expect(service.getAuthenticatedUser()).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('should map GitHub 422 to BadRequestException', async () => {
    octokitMock.users.getAuthenticated.mockRejectedValue({
      status: 422,
      message: 'Validation Failed',
    });

    await expect(service.getAuthenticatedUser()).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('should map GitHub 500 errors to ServiceUnavailableException', async () => {
    octokitMock.users.getAuthenticated.mockRejectedValue({
      status: 500,
      message: 'Internal Server Error',
    });

    await expect(service.getAuthenticatedUser()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('should handle network errors as ServiceUnavailableException', async () => {
    octokitMock.users.getAuthenticated.mockRejectedValue(
      new Error('Network connection failed'),
    );

    await expect(service.getAuthenticatedUser()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('should preserve existing NestJS HTTP exceptions', async () => {
    octokitMock.users.getAuthenticated.mockRejectedValue(
      new NotFoundException('Custom application exception'),
    );

    await expect(service.getAuthenticatedUser()).rejects.toThrow(
      'Custom application exception',
    );
  });

  it('should throw an error when GitHub token is missing', () => {
    const configService = {
      get: vi.fn().mockReturnValue(undefined),
    } as unknown as ConfigService;

    expect(() => new GithubService(configService)).toThrow(
      'GITHUB_TOKEN is not configured.',
    );
  });
});
