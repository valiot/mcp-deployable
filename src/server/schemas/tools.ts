/**
 * Zod schemas for tool input/output validation
 */

import { z } from 'zod';

// Input Schemas
export const ListPRsSchema = z.object({
  owner: z.string().min(1, 'Owner is required'),
  repo: z.string().min(1, 'Repository name is required'),
  state: z.enum(['open', 'closed', 'all']).optional().default('open'),
  head: z.string().optional(),
  base: z.string().optional(),
  per_page: z.number().min(1).max(100).optional().default(30),
});

export const GetPRSchema = z.object({
  owner: z.string().min(1, 'Owner is required'),
  repo: z.string().min(1, 'Repository name is required'),
  pull_number: z.number().int().positive('Pull request number must be positive'),
});

export const CreatePRSchema = z.object({
  owner: z.string().min(1, 'Owner is required'),
  repo: z.string().min(1, 'Repository name is required'),
  title: z.string().min(1, 'Title is required'),
  body: z.string().optional(),
  head: z.string().min(1, 'Head branch is required'),
  base: z.string().min(1, 'Base branch is required'),
  draft: z.boolean().optional().default(false),
});

export const UpdatePRSchema = z.object({
  owner: z.string().min(1, 'Owner is required'),
  repo: z.string().min(1, 'Repository name is required'),
  pull_number: z.number().int().positive('Pull request number must be positive'),
  title: z.string().optional(),
  body: z.string().optional(),
  state: z.enum(['open', 'closed']).optional(),
  base: z.string().optional(),
}).refine(data => data.title || data.body || data.state || data.base, {
  message: 'At least one field to update must be provided',
});

export const AddCommentSchema = z.object({
  owner: z.string().min(1, 'Owner is required'),
  repo: z.string().min(1, 'Repository name is required'),
  pull_number: z.number().int().positive('Pull request number must be positive'),
  body: z.string().min(1, 'Comment body is required'),
});

export const MergePRSchema = z.object({
  owner: z.string().min(1, 'Owner is required'),
  repo: z.string().min(1, 'Repository name is required'),
  pull_number: z.number().int().positive('Pull request number must be positive'),
  commit_title: z.string().optional(),
  commit_message: z.string().optional(),
  merge_method: z.enum(['merge', 'squash', 'rebase']).optional().default('merge'),
});

export const RequestReviewersSchema = z.object({
  owner: z.string().min(1, 'Owner is required'),
  repo: z.string().min(1, 'Repository name is required'),
  pull_number: z.number().int().positive('Pull request number must be positive'),
  reviewers: z.array(z.string()).optional(),
  team_reviewers: z.array(z.string()).optional(),
}).refine(data => (data.reviewers && data.reviewers.length > 0) || (data.team_reviewers && data.team_reviewers.length > 0), {
  message: 'At least one reviewer or team reviewer must be provided',
});

export const ManageLabelsSchema = z.object({
  owner: z.string().min(1, 'Owner is required'),
  repo: z.string().min(1, 'Repository name is required'),
  pull_number: z.number().int().positive('Pull request number must be positive'),
  labels: z.array(z.string()).min(1, 'At least one label is required'),
});

// Output Schemas
export const PullRequestSchema = z.object({
  number: z.number(),
  title: z.string(),
  body: z.string().nullable(),
  state: z.enum(['open', 'closed']),
  html_url: z.string().url(),
  user: z.object({
    login: z.string(),
    avatar_url: z.string().url(),
  }),
  head: z.object({
    ref: z.string(),
    sha: z.string(),
  }),
  base: z.object({
    ref: z.string(),
    sha: z.string(),
  }),
  draft: z.boolean(),
  merged: z.boolean(),
  mergeable: z.boolean().nullable(),
  mergeable_state: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
  closed_at: z.string().nullable(),
  merged_at: z.string().nullable(),
});

export const CommentSchema = z.object({
  id: z.number(),
  body: z.string(),
  user: z.object({
    login: z.string(),
  }),
  created_at: z.string(),
  updated_at: z.string(),
  html_url: z.string().url(),
});

export const LabelSchema = z.object({
  id: z.number(),
  name: z.string(),
  color: z.string(),
  description: z.string().nullable(),
});

export const MergeResultSchema = z.object({
  sha: z.string(),
  merged: z.boolean(),
  message: z.string(),
});

// Type exports
export type ListPRsInput = z.infer<typeof ListPRsSchema>;
export type GetPRInput = z.infer<typeof GetPRSchema>;
export type CreatePRInput = z.infer<typeof CreatePRSchema>;
export type UpdatePRInput = z.infer<typeof UpdatePRSchema>;
export type AddCommentInput = z.infer<typeof AddCommentSchema>;
export type MergePRInput = z.infer<typeof MergePRSchema>;
export type RequestReviewersInput = z.infer<typeof RequestReviewersSchema>;
export type ManageLabelsInput = z.infer<typeof ManageLabelsSchema>;

