/**
 * GitHub tools implementation using Octokit REST API
 */

import { Octokit } from '@octokit/rest';
import type {
  PullRequest,
  PRComment,
  ListPRsParams,
  GetPRParams,
  CreatePRParams,
  UpdatePRParams,
  AddCommentParams,
  MergePRParams,
  RequestReviewersParams,
  ManageLabelsParams,
} from '../../types/github.js';

export class GitHubTools {
  private octokit: Octokit;

  constructor(token: string) {
    this.octokit = new Octokit({ auth: token });
  }

  /**
   * List pull requests with optional filters
   */
  async listPRs(params: ListPRsParams): Promise<PullRequest[]> {
    try {
      const response = await this.octokit.rest.pulls.list({
        owner: params.owner,
        repo: params.repo,
        state: params.state || 'open',
        head: params.head,
        base: params.base,
        per_page: params.per_page || 30,
      });

      return response.data.map(this.mapPullRequest);
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  /**
   * Get detailed information about a specific PR
   */
  async getPR(params: GetPRParams): Promise<PullRequest> {
    try {
      const response = await this.octokit.rest.pulls.get({
        owner: params.owner,
        repo: params.repo,
        pull_number: params.pull_number,
      });

      return this.mapPullRequest(response.data);
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  /**
   * Create a new pull request
   */
  async createPR(params: CreatePRParams): Promise<PullRequest> {
    try {
      const response = await this.octokit.rest.pulls.create({
        owner: params.owner,
        repo: params.repo,
        title: params.title,
        body: params.body,
        head: params.head,
        base: params.base,
        draft: params.draft || false,
      });

      return this.mapPullRequest(response.data);
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  /**
   * Update an existing pull request
   */
  async updatePR(params: UpdatePRParams): Promise<PullRequest> {
    try {
      const response = await this.octokit.rest.pulls.update({
        owner: params.owner,
        repo: params.repo,
        pull_number: params.pull_number,
        title: params.title,
        body: params.body,
        state: params.state,
        base: params.base,
      });

      return this.mapPullRequest(response.data);
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  /**
   * Add a comment to a pull request
   */
  async addComment(params: AddCommentParams): Promise<PRComment> {
    try {
      const response = await this.octokit.rest.issues.createComment({
        owner: params.owner,
        repo: params.repo,
        issue_number: params.pull_number,
        body: params.body,
      });

      return {
        id: response.data.id,
        body: response.data.body || '',
        user: {
          login: response.data.user?.login || 'unknown',
        },
        created_at: response.data.created_at,
        updated_at: response.data.updated_at,
        html_url: response.data.html_url,
      };
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  /**
   * Merge a pull request
   */
  async mergePR(params: MergePRParams): Promise<{ sha: string; merged: boolean; message: string }> {
    try {
      const response = await this.octokit.rest.pulls.merge({
        owner: params.owner,
        repo: params.repo,
        pull_number: params.pull_number,
        commit_title: params.commit_title,
        commit_message: params.commit_message,
        merge_method: params.merge_method || 'merge',
      });

      return {
        sha: response.data.sha,
        merged: response.data.merged,
        message: response.data.message,
      };
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  /**
   * Request reviewers for a pull request
   */
  async requestReviewers(params: RequestReviewersParams): Promise<PullRequest> {
    try {
      const response = await this.octokit.rest.pulls.requestReviewers({
        owner: params.owner,
        repo: params.repo,
        pull_number: params.pull_number,
        reviewers: params.reviewers,
        team_reviewers: params.team_reviewers,
      });

      return this.mapPullRequest(response.data);
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  /**
   * Add labels to a pull request
   */
  async addLabels(params: ManageLabelsParams): Promise<{ name: string; color: string; description: string | null }[]> {
    try {
      const response = await this.octokit.rest.issues.addLabels({
        owner: params.owner,
        repo: params.repo,
        issue_number: params.pull_number,
        labels: params.labels,
      });

      return response.data.map(label => ({
        name: label.name,
        color: label.color,
        description: label.description || null,
      }));
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  /**
   * Remove labels from a pull request
   */
  async removeLabels(params: ManageLabelsParams): Promise<void> {
    try {
      for (const label of params.labels) {
        await this.octokit.rest.issues.removeLabel({
          owner: params.owner,
          repo: params.repo,
          issue_number: params.pull_number,
          name: label,
        });
      }
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  /**
   * Map GitHub API response to our PullRequest type
   */
  private mapPullRequest(data: any): PullRequest {
    return {
      number: data.number,
      title: data.title,
      body: data.body,
      state: data.state,
      html_url: data.html_url,
      user: {
        login: data.user.login,
        avatar_url: data.user.avatar_url,
      },
      head: {
        ref: data.head.ref,
        sha: data.head.sha,
      },
      base: {
        ref: data.base.ref,
        sha: data.base.sha,
      },
      draft: data.draft || false,
      merged: data.merged || false,
      mergeable: data.mergeable,
      mergeable_state: data.mergeable_state || 'unknown',
      created_at: data.created_at,
      updated_at: data.updated_at,
      closed_at: data.closed_at,
      merged_at: data.merged_at,
    };
  }

  /**
   * Handle GitHub API errors
   */
  private handleError(error: any): Error {
    if (error.status) {
      const message = error.response?.data?.message || error.message;
      return new Error(`GitHub API error (${error.status}): ${message}`);
    }
    return error instanceof Error ? error : new Error(String(error));
  }
}

