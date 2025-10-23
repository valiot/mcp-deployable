# Changelog

All notable changes to the GitHub MCP Server will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2024-01-15

### Added

- Initial release of GitHub MCP Server
- 9 GitHub tools for PR management:
  - `list_prs` - List pull requests with filters
  - `get_pr` - Get detailed PR information
  - `create_pr` - Create new pull request
  - `update_pr` - Update existing pull request
  - `add_pr_comment` - Add comment to PR
  - `merge_pr` - Merge pull request
  - `request_pr_reviewers` - Request PR reviewers
  - `add_pr_labels` - Add labels to PR
  - `remove_pr_labels` - Remove labels from PR
- MCP protocol compliance via official TypeScript SDK
- Type-safe implementation with TypeScript and Zod validation
- Stdio transport for local development
- HTTP transport for Cloudflare Workers deployment
- Comprehensive test suite with 23 golden tests
- Example test client demonstrating usage
- Full documentation:
  - README with setup and usage
  - QUICKSTART guide for rapid setup
  - EXAMPLES with detailed use cases
  - ARCHITECTURE documentation
  - DEPLOYMENT guide for Cloudflare Workers
- Cloudflare Workers support with wrangler configuration
- GitHub PAT authentication
- Error handling with proper MCP error codes
- CORS support for cross-origin requests

### Developer Experience

- TypeScript with strict typing
- Zod schemas for runtime validation
- Vitest for testing
- ESBuild for Workers bundling
- Hot reload support in development
- Clear error messages

### Documentation

- Comprehensive README
- Quick start guide
- Detailed examples for all tools
- Architecture documentation
- Deployment guide
- API reference via TypeScript types

## [Unreleased]

### Planned Features

- GitHub App authentication support
- Caching layer using Cloudflare KV
- Rate limiting middleware
- Batch operations support
- Webhook integration
- Additional GitHub operations:
  - Issue management
  - Branch operations
  - Repository management
  - Actions workflow management
- Integration tests with real GitHub API
- Performance monitoring and metrics
- Admin dashboard
- Multi-repository support
- Organization-level operations

### Under Consideration

- GraphQL API support (in addition to REST)
- GitHub Actions workflow as MCP tool
- Git operations (commit, push, etc.)
- Code review automation
- PR template enforcement
- Automated changelog generation
- Slack/Discord notifications
- Custom rule engine for PR workflows

## Version History

- **0.1.0** - Initial release with core PR management features

## Migration Guides

### Future: 0.1.x to 0.2.x

TBD - Will include breaking changes guide when 0.2.0 is released.

## Support

For issues, feature requests, or questions:
- GitHub Issues: [Create an issue](https://github.com/your-org/github-mcp-server/issues)
- Documentation: See README.md and related docs

