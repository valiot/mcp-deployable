#!/usr/bin/env node

/**
 * MCP Server for GitHub operations
 * Connects to LLMs via MCP protocol and executes GitHub API operations
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ErrorCode,
  McpError,
} from '@modelcontextprotocol/sdk/types.js';
import { GitHubTools } from './tools/github-tools.js';
import {
  ListPRsSchema,
  GetPRSchema,
  CreatePRSchema,
  UpdatePRSchema,
  AddCommentSchema,
  MergePRSchema,
  RequestReviewersSchema,
  ManageLabelsSchema,
} from './schemas/tools.js';

// Get GitHub token from environment
const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
if (!GITHUB_TOKEN) {
  console.error('Error: GITHUB_TOKEN environment variable is required');
  process.exit(1);
}

// Initialize GitHub tools
const githubTools = new GitHubTools(GITHUB_TOKEN);

// Create MCP server
const server = new Server(
  {
    name: 'github-mcp-server',
    version: '0.1.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Tool definitions
const TOOLS = [
  {
    name: 'list_prs',
    description: 'List pull requests in a repository with optional filters',
    inputSchema: {
      type: 'object',
      properties: {
        owner: {
          type: 'string',
          description: 'Repository owner (username or organization)',
        },
        repo: {
          type: 'string',
          description: 'Repository name',
        },
        state: {
          type: 'string',
          enum: ['open', 'closed', 'all'],
          description: 'Filter by state (default: open)',
          default: 'open',
        },
        head: {
          type: 'string',
          description: 'Filter by head branch (format: user:ref-name or org:ref-name)',
        },
        base: {
          type: 'string',
          description: 'Filter by base branch',
        },
        per_page: {
          type: 'number',
          description: 'Number of results per page (1-100, default: 30)',
          minimum: 1,
          maximum: 100,
          default: 30,
        },
      },
      required: ['owner', 'repo'],
    },
  },
  {
    name: 'get_pr',
    description: 'Get detailed information about a specific pull request',
    inputSchema: {
      type: 'object',
      properties: {
        owner: {
          type: 'string',
          description: 'Repository owner (username or organization)',
        },
        repo: {
          type: 'string',
          description: 'Repository name',
        },
        pull_number: {
          type: 'number',
          description: 'Pull request number',
        },
      },
      required: ['owner', 'repo', 'pull_number'],
    },
  },
  {
    name: 'create_pr',
    description: 'Create a new pull request',
    inputSchema: {
      type: 'object',
      properties: {
        owner: {
          type: 'string',
          description: 'Repository owner (username or organization)',
        },
        repo: {
          type: 'string',
          description: 'Repository name',
        },
        title: {
          type: 'string',
          description: 'The title of the pull request',
        },
        body: {
          type: 'string',
          description: 'The contents of the pull request (supports markdown)',
        },
        head: {
          type: 'string',
          description: 'The name of the branch where your changes are implemented',
        },
        base: {
          type: 'string',
          description: 'The name of the branch you want the changes pulled into',
        },
        draft: {
          type: 'boolean',
          description: 'Create as a draft pull request (default: false)',
          default: false,
        },
      },
      required: ['owner', 'repo', 'title', 'head', 'base'],
    },
  },
  {
    name: 'update_pr',
    description: 'Update an existing pull request (title, body, state, or base branch)',
    inputSchema: {
      type: 'object',
      properties: {
        owner: {
          type: 'string',
          description: 'Repository owner (username or organization)',
        },
        repo: {
          type: 'string',
          description: 'Repository name',
        },
        pull_number: {
          type: 'number',
          description: 'Pull request number',
        },
        title: {
          type: 'string',
          description: 'The new title of the pull request',
        },
        body: {
          type: 'string',
          description: 'The new contents of the pull request',
        },
        state: {
          type: 'string',
          enum: ['open', 'closed'],
          description: 'The new state of the pull request',
        },
        base: {
          type: 'string',
          description: 'The new base branch',
        },
      },
      required: ['owner', 'repo', 'pull_number'],
    },
  },
  {
    name: 'add_pr_comment',
    description: 'Add a comment to a pull request',
    inputSchema: {
      type: 'object',
      properties: {
        owner: {
          type: 'string',
          description: 'Repository owner (username or organization)',
        },
        repo: {
          type: 'string',
          description: 'Repository name',
        },
        pull_number: {
          type: 'number',
          description: 'Pull request number',
        },
        body: {
          type: 'string',
          description: 'The comment text (supports markdown)',
        },
      },
      required: ['owner', 'repo', 'pull_number', 'body'],
    },
  },
  {
    name: 'merge_pr',
    description: 'Merge a pull request',
    inputSchema: {
      type: 'object',
      properties: {
        owner: {
          type: 'string',
          description: 'Repository owner (username or organization)',
        },
        repo: {
          type: 'string',
          description: 'Repository name',
        },
        pull_number: {
          type: 'number',
          description: 'Pull request number',
        },
        commit_title: {
          type: 'string',
          description: 'Title for the merge commit',
        },
        commit_message: {
          type: 'string',
          description: 'Extra detail to append to the merge commit message',
        },
        merge_method: {
          type: 'string',
          enum: ['merge', 'squash', 'rebase'],
          description: 'Merge method to use (default: merge)',
          default: 'merge',
        },
      },
      required: ['owner', 'repo', 'pull_number'],
    },
  },
  {
    name: 'request_pr_reviewers',
    description: 'Request reviewers for a pull request',
    inputSchema: {
      type: 'object',
      properties: {
        owner: {
          type: 'string',
          description: 'Repository owner (username or organization)',
        },
        repo: {
          type: 'string',
          description: 'Repository name',
        },
        pull_number: {
          type: 'number',
          description: 'Pull request number',
        },
        reviewers: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array of user logins to request reviews from',
        },
        team_reviewers: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array of team slugs to request reviews from',
        },
      },
      required: ['owner', 'repo', 'pull_number'],
    },
  },
  {
    name: 'add_pr_labels',
    description: 'Add labels to a pull request',
    inputSchema: {
      type: 'object',
      properties: {
        owner: {
          type: 'string',
          description: 'Repository owner (username or organization)',
        },
        repo: {
          type: 'string',
          description: 'Repository name',
        },
        pull_number: {
          type: 'number',
          description: 'Pull request number',
        },
        labels: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array of label names to add',
        },
      },
      required: ['owner', 'repo', 'pull_number', 'labels'],
    },
  },
  {
    name: 'remove_pr_labels',
    description: 'Remove labels from a pull request',
    inputSchema: {
      type: 'object',
      properties: {
        owner: {
          type: 'string',
          description: 'Repository owner (username or organization)',
        },
        repo: {
          type: 'string',
          description: 'Repository name',
        },
        pull_number: {
          type: 'number',
          description: 'Pull request number',
        },
        labels: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array of label names to remove',
        },
      },
      required: ['owner', 'repo', 'pull_number', 'labels'],
    },
  },
];

// Register list_tools handler
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools: TOOLS };
});

// Register call_tool handler
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    let result: any;

    switch (name) {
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
        throw new McpError(
          ErrorCode.MethodNotFound,
          `Unknown tool: ${name}`
        );
    }

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  } catch (error: any) {
    // Handle validation errors
    if (error.name === 'ZodError') {
      throw new McpError(
        ErrorCode.InvalidParams,
        `Validation error: ${error.errors.map((e: any) => e.message).join(', ')}`
      );
    }

    // Handle other errors
    throw new McpError(
      ErrorCode.InternalError,
      error.message || 'An unknown error occurred'
    );
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('GitHub MCP Server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});

