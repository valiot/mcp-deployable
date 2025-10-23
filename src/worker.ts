/**
 * Cloudflare Workers entry point for GitHub MCP Server
 * Exposes MCP server functionality via HTTP endpoints
 */

import { GitHubTools } from './server/tools/github-tools.js';
import {
  ListPRsSchema,
  GetPRSchema,
  CreatePRSchema,
  UpdatePRSchema,
  AddCommentSchema,
  MergePRSchema,
  RequestReviewersSchema,
  ManageLabelsSchema,
} from './server/schemas/tools.js';

interface Env {
  GITHUB_TOKEN: string;
}

// CORS headers for cross-origin requests
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json',
};

// Tool metadata
const TOOLS = [
  {
    name: 'list_prs',
    description: 'List pull requests in a repository with optional filters',
  },
  {
    name: 'get_pr',
    description: 'Get detailed information about a specific pull request',
  },
  {
    name: 'create_pr',
    description: 'Create a new pull request',
  },
  {
    name: 'update_pr',
    description: 'Update an existing pull request',
  },
  {
    name: 'add_pr_comment',
    description: 'Add a comment to a pull request',
  },
  {
    name: 'merge_pr',
    description: 'Merge a pull request',
  },
  {
    name: 'request_pr_reviewers',
    description: 'Request reviewers for a pull request',
  },
  {
    name: 'add_pr_labels',
    description: 'Add labels to a pull request',
  },
  {
    name: 'remove_pr_labels',
    description: 'Remove labels from a pull request',
  },
];

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: CORS_HEADERS });
    }

    const url = new URL(request.url);

    // Health check endpoint
    if (url.pathname === '/health' || url.pathname === '/') {
      return new Response(
        JSON.stringify({
          status: 'healthy',
          service: 'github-mcp-server',
          version: '0.1.0',
        }),
        { headers: CORS_HEADERS }
      );
    }

    // List available tools
    if (url.pathname === '/tools' && request.method === 'GET') {
      return new Response(JSON.stringify({ tools: TOOLS }), {
        headers: CORS_HEADERS,
      });
    }

    // Invoke a tool
    if (url.pathname === '/invoke' && request.method === 'POST') {
      try {
        // Validate GitHub token
        if (!env.GITHUB_TOKEN) {
          return new Response(
            JSON.stringify({
              error: 'GITHUB_TOKEN not configured',
              code: 'MISSING_TOKEN',
            }),
            { status: 500, headers: CORS_HEADERS }
          );
        }

        // Parse request body
        const body = await request.json() as { tool: string; arguments: any };
        const { tool, arguments: args } = body;

        if (!tool) {
          return new Response(
            JSON.stringify({
              error: 'Tool name is required',
              code: 'INVALID_REQUEST',
            }),
            { status: 400, headers: CORS_HEADERS }
          );
        }

        // Initialize GitHub tools
        const githubTools = new GitHubTools(env.GITHUB_TOKEN);

        let result: any;

        // Execute tool
        switch (tool) {
          case 'list_prs': {
            const params = ListPRsSchema.parse(args);
            result = await githubTools.listPRs(params);
            break;
          }

          case 'get_pr': {
            const params = GetPRSchema.parse(args);
            result = await githubTools.getPR(params);
            break;
          }

          case 'create_pr': {
            const params = CreatePRSchema.parse(args);
            result = await githubTools.createPR(params);
            break;
          }

          case 'update_pr': {
            const params = UpdatePRSchema.parse(args);
            result = await githubTools.updatePR(params);
            break;
          }

          case 'add_pr_comment': {
            const params = AddCommentSchema.parse(args);
            result = await githubTools.addComment(params);
            break;
          }

          case 'merge_pr': {
            const params = MergePRSchema.parse(args);
            result = await githubTools.mergePR(params);
            break;
          }

          case 'request_pr_reviewers': {
            const params = RequestReviewersSchema.parse(args);
            result = await githubTools.requestReviewers(params);
            break;
          }

          case 'add_pr_labels': {
            const params = ManageLabelsSchema.parse(args);
            result = await githubTools.addLabels(params);
            break;
          }

          case 'remove_pr_labels': {
            const params = ManageLabelsSchema.parse(args);
            await githubTools.removeLabels(params);
            result = { success: true, message: 'Labels removed successfully' };
            break;
          }

          default:
            return new Response(
              JSON.stringify({
                error: `Unknown tool: ${tool}`,
                code: 'TOOL_NOT_FOUND',
              }),
              { status: 404, headers: CORS_HEADERS }
            );
        }

        return new Response(JSON.stringify({ result }), {
          headers: CORS_HEADERS,
        });
      } catch (error: any) {
        // Handle validation errors
        if (error.name === 'ZodError') {
          return new Response(
            JSON.stringify({
              error: 'Validation error',
              code: 'INVALID_PARAMS',
              details: error.errors,
            }),
            { status: 400, headers: CORS_HEADERS }
          );
        }

        // Handle other errors
        return new Response(
          JSON.stringify({
            error: error.message || 'Internal server error',
            code: 'INTERNAL_ERROR',
          }),
          { status: 500, headers: CORS_HEADERS }
        );
      }
    }

    // 404 for unknown routes
    return new Response(
      JSON.stringify({
        error: 'Not found',
        code: 'NOT_FOUND',
        availableEndpoints: ['/health', '/tools', '/invoke'],
      }),
      { status: 404, headers: CORS_HEADERS }
    );
  },
};

