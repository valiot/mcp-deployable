/**
 * TypeScript types for GitHub operations
 */

export interface PullRequest {
  number: number;
  title: string;
  body: string | null;
  state: 'open' | 'closed';
  html_url: string;
  user: {
    login: string;
    avatar_url: string;
  };
  head: {
    ref: string;
    sha: string;
  };
  base: {
    ref: string;
    sha: string;
  };
  draft: boolean;
  merged: boolean;
  mergeable: boolean | null;
  mergeable_state: string;
  created_at: string;
  updated_at: string;
  closed_at: string | null;
  merged_at: string | null;
}

export interface PRComment {
  id: number;
  body: string;
  user: {
    login: string;
  };
  created_at: string;
  updated_at: string;
  html_url: string;
}

export interface PRLabel {
  id: number;
  name: string;
  color: string;
  description: string | null;
}

export interface GitHubError {
  message: string;
  status: number;
  documentation_url?: string;
}

export interface ListPRsParams {
  owner: string;
  repo: string;
  state?: 'open' | 'closed' | 'all';
  head?: string;
  base?: string;
  per_page?: number;
}

export interface GetPRParams {
  owner: string;
  repo: string;
  pull_number: number;
}

export interface CreatePRParams {
  owner: string;
  repo: string;
  title: string;
  body?: string;
  head: string;
  base: string;
  draft?: boolean;
}

export interface UpdatePRParams {
  owner: string;
  repo: string;
  pull_number: number;
  title?: string;
  body?: string;
  state?: 'open' | 'closed';
  base?: string;
}

export interface AddCommentParams {
  owner: string;
  repo: string;
  pull_number: number;
  body: string;
}

export interface MergePRParams {
  owner: string;
  repo: string;
  pull_number: number;
  commit_title?: string;
  commit_message?: string;
  merge_method?: 'merge' | 'squash' | 'rebase';
}

export interface RequestReviewersParams {
  owner: string;
  repo: string;
  pull_number: number;
  reviewers?: string[];
  team_reviewers?: string[];
}

export interface ManageLabelsParams {
  owner: string;
  repo: string;
  pull_number: number;
  labels: string[];
}

