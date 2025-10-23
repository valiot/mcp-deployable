#!/usr/bin/env node

/**
 * Test client for GitHub MCP Server
 * Demonstrates how to connect to the MCP server and call GitHub tools
 */

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

async function main() {
  console.log('🚀 Starting GitHub MCP Test Client\n');

  // Check for GitHub token
  if (!process.env.GITHUB_TOKEN) {
    console.error('❌ Error: GITHUB_TOKEN environment variable is required');
    console.error('Set it with: export GITHUB_TOKEN=your_token_here');
    process.exit(1);
  }

  // Create client
  const client = new Client(
    {
      name: 'github-mcp-test-client',
      version: '0.1.0',
    },
    {
      capabilities: {},
    }
  );

  // Connect via stdio transport
  const transport = new StdioClientTransport({
    command: 'tsx',
    args: ['src/server/index.ts'],
    env: process.env as Record<string, string>,
  });

  await client.connect(transport);
  console.log('✅ Connected to MCP server\n');

  try {
    // List available tools
    console.log('📋 Available tools:');
    const toolsResponse = await client.listTools();
    toolsResponse.tools.forEach((tool: any) => {
      console.log(`  - ${tool.name}: ${tool.description}`);
    });
    console.log('');

    // Example 1: List open PRs
    console.log('📦 Example 1: Listing open PRs');
    console.log('Call: list_prs({ owner: "modelcontextprotocol", repo: "typescript-sdk" })\n');
    
    const listResult = await client.callTool({
      name: 'list_prs',
      arguments: {
        owner: 'modelcontextprotocol',
        repo: 'typescript-sdk',
        state: 'open',
        per_page: 5,
      },
    });
    
    const content = (listResult.content as any[])[0];
    const prs = JSON.parse((content as any).text as string);
    console.log(`Found ${prs.length} open PR(s):`);
    prs.forEach((pr: any) => {
      console.log(`  #${pr.number}: ${pr.title}`);
      console.log(`    State: ${pr.state}, Draft: ${pr.draft}`);
      console.log(`    URL: ${pr.html_url}`);
    });
    console.log('');

    // Example 2: Get details of first PR (if exists)
    if (prs.length > 0) {
      const firstPR = prs[0];
      console.log(`📝 Example 2: Getting details of PR #${firstPR.number}`);
      console.log(`Call: get_pr({ owner: "modelcontextprotocol", repo: "typescript-sdk", pull_number: ${firstPR.number} })\n`);

      const prResult = await client.callTool({
        name: 'get_pr',
        arguments: {
          owner: 'modelcontextprotocol',
          repo: 'typescript-sdk',
          pull_number: firstPR.number,
        },
      });

      const prContent = (prResult.content as any[])[0];
      const prDetails = JSON.parse((prContent as any).text as string);
      console.log(`PR #${prDetails.number}: ${prDetails.title}`);
      console.log(`  Author: ${prDetails.user.login}`);
      console.log(`  State: ${prDetails.state}`);
      console.log(`  Merged: ${prDetails.merged}`);
      console.log(`  Mergeable: ${prDetails.mergeable ?? 'unknown'}`);
      console.log(`  Head: ${prDetails.head.ref} (${prDetails.head.sha.substring(0, 7)})`);
      console.log(`  Base: ${prDetails.base.ref} (${prDetails.base.sha.substring(0, 7)})`);
      console.log(`  Created: ${new Date(prDetails.created_at).toLocaleString()}`);
      if (prDetails.body) {
        console.log(`  Description: ${prDetails.body.substring(0, 100)}...`);
      }
      console.log('');
    }

    // Example 3: Demonstrate tool schema
    console.log('🔧 Example 3: Tool schemas');
    console.log('Each tool has a defined input schema for validation:');
    const createPRTool = toolsResponse.tools.find((t: any) => t.name === 'create_pr');
    if (createPRTool) {
      console.log('\nCreate PR tool schema:');
      console.log(JSON.stringify(createPRTool.inputSchema, null, 2));
    }
    console.log('');

    console.log('✅ Test client completed successfully!');
    console.log('\n💡 Usage tips:');
    console.log('  - All tools validate inputs using Zod schemas');
    console.log('  - The server can be used with any MCP-compatible LLM');
    console.log('  - Set GITHUB_TOKEN environment variable for authentication');
    console.log('  - Tools include: list, get, create, update, merge PRs, manage labels, request reviewers');

  } catch (error: any) {
    console.error('❌ Error:', error.message);
    if (error.code) {
      console.error(`   Code: ${error.code}`);
    }
  } finally {
    // Cleanup
    await client.close();
    console.log('\n👋 Connection closed');
  }
}

main().catch(console.error);

