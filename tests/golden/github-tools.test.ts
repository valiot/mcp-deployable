/**
 * Golden tests for GitHub tools
 * Validates schema compliance and tool behavior with mock responses
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { GitHubTools } from '../../src/server/tools/github-tools.js';
import {
  ListPRsSchema,
  GetPRSchema,
  CreatePRSchema,
  UpdatePRSchema,
  AddCommentSchema,
  MergePRSchema,
  RequestReviewersSchema,
  ManageLabelsSchema,
  PullRequestSchema,
} from '../../src/server/schemas/tools.js';
import { readFileSync } from 'fs';
import { join } from 'path';

// Load golden fixtures
const loadFixture = (filename: string) => {
  const path = join(__dirname, 'fixtures', filename);
  return JSON.parse(readFileSync(path, 'utf-8'));
};

describe('GitHub Tools Schema Validation', () => {
  describe('Input Schema Validation', () => {
    it('should validate list_prs input', () => {
      const validInput = {
        owner: 'octocat',
        repo: 'hello-world',
        state: 'open' as const,
        per_page: 30,
      };

      const result = ListPRsSchema.safeParse(validInput);
      expect(result.success).toBe(true);
    });

    it('should reject invalid list_prs input', () => {
      const invalidInput = {
        owner: '',
        repo: 'hello-world',
        per_page: 150, // exceeds max
      };

      const result = ListPRsSchema.safeParse(invalidInput);
      expect(result.success).toBe(false);
    });

    it('should validate get_pr input', () => {
      const validInput = {
        owner: 'octocat',
        repo: 'hello-world',
        pull_number: 123,
      };

      const result = GetPRSchema.safeParse(validInput);
      expect(result.success).toBe(true);
    });

    it('should reject negative pull_number', () => {
      const invalidInput = {
        owner: 'octocat',
        repo: 'hello-world',
        pull_number: -1,
      };

      const result = GetPRSchema.safeParse(invalidInput);
      expect(result.success).toBe(false);
    });

    it('should validate create_pr input', () => {
      const validInput = {
        owner: 'octocat',
        repo: 'hello-world',
        title: 'New feature',
        head: 'feature-branch',
        base: 'main',
        draft: false,
      };

      const result = CreatePRSchema.safeParse(validInput);
      expect(result.success).toBe(true);
    });

    it('should validate update_pr input', () => {
      const validInput = {
        owner: 'octocat',
        repo: 'hello-world',
        pull_number: 123,
        title: 'Updated title',
      };

      const result = UpdatePRSchema.safeParse(validInput);
      expect(result.success).toBe(true);
    });

    it('should reject update_pr with no fields to update', () => {
      const invalidInput = {
        owner: 'octocat',
        repo: 'hello-world',
        pull_number: 123,
      };

      const result = UpdatePRSchema.safeParse(invalidInput);
      expect(result.success).toBe(false);
    });

    it('should validate add_comment input', () => {
      const validInput = {
        owner: 'octocat',
        repo: 'hello-world',
        pull_number: 123,
        body: 'Great work!',
      };

      const result = AddCommentSchema.safeParse(validInput);
      expect(result.success).toBe(true);
    });

    it('should validate merge_pr input', () => {
      const validInput = {
        owner: 'octocat',
        repo: 'hello-world',
        pull_number: 123,
        merge_method: 'squash' as const,
      };

      const result = MergePRSchema.safeParse(validInput);
      expect(result.success).toBe(true);
    });

    it('should validate request_reviewers input', () => {
      const validInput = {
        owner: 'octocat',
        repo: 'hello-world',
        pull_number: 123,
        reviewers: ['user1', 'user2'],
      };

      const result = RequestReviewersSchema.safeParse(validInput);
      expect(result.success).toBe(true);
    });

    it('should reject request_reviewers with no reviewers', () => {
      const invalidInput = {
        owner: 'octocat',
        repo: 'hello-world',
        pull_number: 123,
      };

      const result = RequestReviewersSchema.safeParse(invalidInput);
      expect(result.success).toBe(false);
    });

    it('should validate manage_labels input', () => {
      const validInput = {
        owner: 'octocat',
        repo: 'hello-world',
        pull_number: 123,
        labels: ['bug', 'enhancement'],
      };

      const result = ManageLabelsSchema.safeParse(validInput);
      expect(result.success).toBe(true);
    });

    it('should reject manage_labels with empty labels array', () => {
      const invalidInput = {
        owner: 'octocat',
        repo: 'hello-world',
        pull_number: 123,
        labels: [],
      };

      const result = ManageLabelsSchema.safeParse(invalidInput);
      expect(result.success).toBe(false);
    });
  });

  describe('Output Schema Validation', () => {
    it('should validate pull request output against golden fixture', () => {
      const prFixture = loadFixture('pull-request.json');
      const result = PullRequestSchema.safeParse(prFixture);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.number).toBe(123);
        expect(result.data.title).toBe('Add new feature');
        expect(result.data.state).toBe('open');
        expect(result.data.merged).toBe(false);
      }
    });

    it('should reject invalid pull request output', () => {
      const invalidPR = {
        number: 'not-a-number', // invalid
        title: 'Test',
        state: 'invalid-state', // invalid
      };

      const result = PullRequestSchema.safeParse(invalidPR);
      expect(result.success).toBe(false);
    });
  });

  describe('Edge Cases', () => {
    it('should handle optional fields correctly', () => {
      const inputWithDefaults = {
        owner: 'octocat',
        repo: 'hello-world',
      };

      const result = ListPRsSchema.parse(inputWithDefaults);
      expect(result.state).toBe('open'); // default value
      expect(result.per_page).toBe(30); // default value
    });

    it('should handle null values in PR body', () => {
      const prWithNullBody = {
        ...loadFixture('pull-request.json'),
        body: null,
      };

      const result = PullRequestSchema.safeParse(prWithNullBody);
      expect(result.success).toBe(true);
    });

    it('should validate merge methods', () => {
      const methods = ['merge', 'squash', 'rebase'];

      methods.forEach((method) => {
        const input = {
          owner: 'octocat',
          repo: 'hello-world',
          pull_number: 123,
          merge_method: method,
        };

        const result = MergePRSchema.safeParse(input);
        expect(result.success).toBe(true);
      });
    });

    it('should reject invalid merge method', () => {
      const input = {
        owner: 'octocat',
        repo: 'hello-world',
        pull_number: 123,
        merge_method: 'invalid',
      };

      const result = MergePRSchema.safeParse(input);
      expect(result.success).toBe(false);
    });
  });

  describe('Error Scenarios', () => {
    it('should provide meaningful error messages', () => {
      const invalidInput = {
        owner: '',
        repo: '',
        pull_number: -1,
      };

      const result = GetPRSchema.safeParse(invalidInput);
      expect(result.success).toBe(false);
      
      if (!result.success) {
        expect(result.error.errors.length).toBeGreaterThan(0);
        expect(result.error.errors[0].message).toBeTruthy();
      }
    });

    it('should validate required fields', () => {
      const missingFields = {};

      const result = GetPRSchema.safeParse(missingFields);
      expect(result.success).toBe(false);
    });
  });
});

describe('Tool Behavior Determinism', () => {
  it('should consistently parse the same input', () => {
    const input = {
      owner: 'octocat',
      repo: 'hello-world',
      pull_number: 123,
    };

    const result1 = GetPRSchema.parse(input);
    const result2 = GetPRSchema.parse(input);

    expect(result1).toEqual(result2);
  });

  it('should apply defaults consistently', () => {
    const input = {
      owner: 'octocat',
      repo: 'hello-world',
    };

    const result1 = ListPRsSchema.parse(input);
    const result2 = ListPRsSchema.parse(input);

    expect(result1.state).toBe(result2.state);
    expect(result1.per_page).toBe(result2.per_page);
  });
});

