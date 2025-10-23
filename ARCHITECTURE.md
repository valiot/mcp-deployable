# Architecture Documentation

This document describes the architecture and design decisions of the GitHub MCP Server.

## Overview

The GitHub MCP Server is designed as a bridge between Large Language Models (LLMs) and the GitHub API, following the Model Context Protocol (MCP) specification. It enables structured, type-safe interactions with GitHub repositories through a well-defined interface.

## Architecture Layers

```
┌─────────────────────────────────────────────────────────────┐
│                     LLM Layer                                │
│  (OpenAI, Claude, Cursor, or any MCP-compatible client)     │
└────────────────────┬────────────────────────────────────────┘
                     │ MCP Protocol
                     │ (stdio or HTTP)
┌────────────────────▼────────────────────────────────────────┐
│                  MCP Server Layer                            │
│  ┌───────────────────────────────────────────────────┐      │
│  │  Tool Registry & Request Handler                  │      │
│  │  - ListToolsRequestHandler                       │      │
│  │  - CallToolRequestHandler                        │      │
│  └───────────────────────────────────────────────────┘      │
│  ┌───────────────────────────────────────────────────┐      │
│  │  Validation Layer (Zod Schemas)                   │      │
│  │  - Input validation                               │      │
│  │  - Output validation                              │      │
│  │  - Type safety enforcement                        │      │
│  └───────────────────────────────────────────────────┘      │
│  ┌───────────────────────────────────────────────────┐      │
│  │  Error Handling                                    │      │
│  │  - Validation errors → InvalidParams              │      │
│  │  - API errors → InternalError                     │      │
│  │  - Unknown tools → MethodNotFound                 │      │
│  └───────────────────────────────────────────────────┘      │
└────────────────────┬────────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────────┐
│                  Tool Layer                                  │
│  ┌───────────────────────────────────────────────────┐      │
│  │  GitHubTools Class                                 │      │
│  │  - listPRs()                                       │      │
│  │  - getPR()                                         │      │
│  │  - createPR()                                      │      │
│  │  - updatePR()                                      │      │
│  │  - addComment()                                    │      │
│  │  - mergePR()                                       │      │
│  │  - requestReviewers()                              │      │
│  │  - addLabels()                                     │      │
│  │  - removeLabels()                                  │      │
│  └───────────────────────────────────────────────────┘      │
└────────────────────┬────────────────────────────────────────┘
                     │ Octokit REST API
┌────────────────────▼────────────────────────────────────────┐
│                  GitHub API                                  │
│  - Pull Requests                                             │
│  - Issues (for comments)                                     │
│  - Labels                                                    │
└──────────────────────────────────────────────────────────────┘
```

## Components

### 1. MCP Server (`src/server/index.ts`)

**Purpose**: Main entry point that implements the MCP protocol.

**Responsibilities**:
- Initialize server with capabilities
- Register request handlers for `ListTools` and `CallTool`
- Route tool calls to appropriate handlers
- Handle transport layer (stdio)
- Manage server lifecycle

**Key Features**:
- Uses `@modelcontextprotocol/sdk` for protocol compliance
- Stdio transport for local development
- Error handling with MCP error codes
- JSON response formatting

### 2. Cloudflare Worker (`src/worker.ts`)

**Purpose**: HTTP endpoint for production deployment.

**Responsibilities**:
- Expose MCP functionality via HTTP
- Handle CORS for cross-origin requests
- Manage environment variables (secrets)
- Route HTTP requests to tools

**Endpoints**:
- `GET /health` - Health check
- `GET /tools` - List available tools
- `POST /invoke` - Execute a tool

**Key Features**:
- Zero Node.js dependencies
- Compatible with Cloudflare Workers runtime
- Proper CORS headers
- Error responses with HTTP status codes

### 3. GitHub Tools (`src/server/tools/github-tools.ts`)

**Purpose**: Encapsulate all GitHub API operations.

**Responsibilities**:
- Initialize Octokit client with authentication
- Implement each GitHub operation
- Map GitHub API responses to our types
- Handle GitHub API errors

**Design Decisions**:
- Single class for cohesion
- Each method corresponds to one tool
- Private helper methods for mapping and error handling
- Async/await for all operations

### 4. Validation Layer (`src/server/schemas/tools.ts`)

**Purpose**: Ensure type safety and data validation.

**Responsibilities**:
- Define Zod schemas for all inputs
- Define Zod schemas for all outputs
- Export TypeScript types from schemas
- Provide runtime validation

**Key Features**:
- Strict validation with helpful error messages
- Default values where appropriate
- Custom validation rules (e.g., at least one field for update)
- Type inference for TypeScript

### 5. Type Definitions (`src/types/github.ts`)

**Purpose**: Provide TypeScript types for the domain.

**Responsibilities**:
- Define interfaces for GitHub entities
- Define parameter types for operations
- Document expected data structures

**Benefits**:
- IntelliSense support
- Compile-time type checking
- Self-documenting code

## Data Flow

### Request Flow (Stdio)

```
1. LLM sends MCP request via stdin
   ↓
2. StdioServerTransport receives request
   ↓
3. MCP Server parses request
   ↓
4. Request handler (ListTools or CallTool) invoked
   ↓
5. For CallTool:
   a. Validate input with Zod schema
   b. Call GitHubTools method
   c. GitHubTools calls Octokit
   d. Octokit makes HTTP request to GitHub
   e. GitHub API responds
   f. Octokit parses response
   g. GitHubTools maps to our types
   h. Validate output with Zod schema
   i. Format as MCP response
   ↓
6. MCP Server sends response via stdout
   ↓
7. LLM receives and processes response
```

### Request Flow (HTTP/Cloudflare Workers)

```
1. HTTP request to /invoke endpoint
   ↓
2. Worker fetch handler receives request
   ↓
3. CORS headers added
   ↓
4. Request body parsed (tool name + arguments)
   ↓
5. Validate input with Zod schema
   ↓
6. GitHubTools instantiated with token from env
   ↓
7. Tool method called
   ↓
8. Octokit makes request to GitHub API
   ↓
9. GitHub API responds
   ↓
10. Response mapped to our types
   ↓
11. JSON response returned with CORS headers
   ↓
12. Client receives response
```

## Design Patterns

### 1. Separation of Concerns

- **MCP Protocol** (server/index.ts) - Protocol handling
- **Business Logic** (tools/github-tools.ts) - GitHub operations
- **Validation** (schemas/tools.ts) - Data validation
- **Types** (types/github.ts) - Type definitions
- **Deployment** (worker.ts) - Infrastructure

### 2. Dependency Injection

The `GitHubTools` class accepts a GitHub token via constructor:

```typescript
const githubTools = new GitHubTools(GITHUB_TOKEN);
```

Benefits:
- Testable (can inject mock tokens)
- Flexible (can use different tokens for different repos)
- Secure (token not hardcoded)

### 3. Error Boundary

All tool calls wrapped in try/catch with proper error transformation:

```typescript
try {
  // Execute tool
} catch (error) {
  if (error.name === 'ZodError') {
    throw new McpError(ErrorCode.InvalidParams, ...);
  }
  throw new McpError(ErrorCode.InternalError, ...);
}
```

### 4. Schema-Driven Development

All inputs/outputs defined as schemas first, types derived:

```typescript
export const GetPRSchema = z.object({ ... });
export type GetPRInput = z.infer<typeof GetPRSchema>;
```

Benefits:
- Single source of truth
- Runtime validation matches types
- Auto-generated TypeScript types

## Security Architecture

### Authentication Flow

```
Environment Variable (GITHUB_TOKEN)
         ↓
Server/Worker Initialization
         ↓
GitHubTools Constructor
         ↓
Octokit Client (with auth header)
         ↓
GitHub API (authenticated request)
```

### Security Layers

1. **Token Storage**: Environment variables (never in code)
2. **Token Transmission**: HTTPS only (GitHub API requirement)
3. **Input Validation**: Zod schemas prevent injection
4. **Error Messages**: Generic errors, no token leakage
5. **CORS**: Configurable origin restrictions

## Scalability Considerations

### Cloudflare Workers Benefits

1. **Edge Deployment**: Low latency worldwide
2. **Auto-scaling**: Handles traffic spikes
3. **No Cold Starts**: V8 isolates start instantly
4. **Cost-Effective**: Pay per request

### Rate Limiting Strategy

GitHub API limits: 5,000 requests/hour (authenticated)

Strategies:
- Use conditional requests (ETags) when possible
- Cache results in KV storage (future enhancement)
- Implement client-side rate limiting
- Monitor rate limit headers

## Testing Strategy

### 1. Golden Tests

Validate schema compliance with known-good data:

```typescript
const prFixture = loadFixture('pull-request.json');
const result = PullRequestSchema.safeParse(prFixture);
expect(result.success).toBe(true);
```

### 2. Schema Tests

Ensure validation works correctly:

```typescript
const validInput = { owner: 'octocat', repo: 'hello-world', ... };
const result = ListPRsSchema.safeParse(validInput);
expect(result.success).toBe(true);
```

### 3. Integration Tests (Future)

Test against real GitHub API:

```typescript
const tools = new GitHubTools(TEST_TOKEN);
const prs = await tools.listPRs({ owner: 'test', repo: 'test' });
expect(prs).toBeDefined();
```

## Deployment Architecture

### Local Development

```
Developer Machine
├── Node.js Process
│   └── MCP Server (stdio)
└── Test Client
    └── Connects via stdio transport
```

### Cloudflare Workers

```
Edge Network (200+ locations)
├── Worker Instance (V8 Isolate)
│   ├── HTTP Handler
│   │   └── Tool Router
│   ├── GitHubTools
│   │   └── Octokit Client
│   └── Environment Variables
│       └── GITHUB_TOKEN (secret)
└── Client
    └── HTTPS Request
```

## Extension Points

### Adding New Tools

1. Define types in `src/types/github.ts`
2. Define schemas in `src/server/schemas/tools.ts`
3. Implement method in `src/server/tools/github-tools.ts`
4. Register tool in `src/server/index.ts` TOOLS array
5. Add switch case in CallToolRequestHandler
6. Add switch case in `src/worker.ts`
7. Write golden tests
8. Update documentation

### Adding Authentication Methods

Current: GitHub PAT

Future options:
- GitHub App authentication
- OAuth flow
- JWT tokens

Implementation:
1. Add auth strategy to `GitHubTools` constructor
2. Update Octokit initialization
3. Add environment variables
4. Update documentation

### Adding Caching

Use Cloudflare KV for caching:

1. Create KV namespace
2. Add KV binding to worker
3. Cache GET operations
4. Invalidate on write operations
5. Set appropriate TTLs

## Performance Characteristics

### Latency

- **Local (stdio)**: ~10-50ms (process IPC)
- **Worker (HTTP)**: ~50-200ms (network + GitHub API)

### Throughput

- **Cloudflare Workers**: ~1000 req/s per worker
- **GitHub API**: 5000 req/hour (rate limit)

Bottleneck: GitHub API rate limit

### Resource Usage

- **Memory**: ~10MB per worker instance
- **CPU**: <10ms per request (under free tier limit)
- **Bundle Size**: ~500KB (optimized)

## Monitoring and Observability

### Key Metrics

1. **Request Rate**: Requests per minute
2. **Error Rate**: Errors per minute
3. **Latency**: P50, P95, P99
4. **GitHub Rate Limit**: Remaining requests

### Logging Strategy

- **Info**: Tool invocations
- **Error**: Failed requests, validation errors
- **Debug**: GitHub API responses (dev only)

### Future Enhancements

1. Distributed tracing
2. Metrics export to observability platform
3. Alert on error rate spike
4. Dashboard for key metrics

## Trade-offs and Decisions

### Embedded vs. Standalone

**Decision**: Start embedded (server + client in same repo)

**Rationale**:
- Faster iteration during development
- Easy to test end-to-end
- Can be separated later
- Simpler dependency management

### stdio vs. HTTP for MCP

**Decision**: Support both

**Rationale**:
- stdio: Standard for MCP, works with all clients
- HTTP: Easier to deploy, test, monitor
- Both supported by MCP SDK

### Zod vs. JSON Schema

**Decision**: Zod for validation, JSON Schema in tool definitions

**Rationale**:
- Zod provides TypeScript integration
- Zod has better DX and error messages
- JSON Schema required by MCP protocol
- Can convert Zod to JSON Schema if needed

### Octokit vs. Direct API

**Decision**: Use Octokit REST API

**Rationale**:
- Well-maintained official library
- Handles authentication automatically
- Type definitions included
- Pagination helpers
- Rate limit handling

## Conclusion

The GitHub MCP Server is designed with:
- **Modularity**: Clear separation of concerns
- **Type Safety**: TypeScript + Zod validation
- **Flexibility**: Works with any MCP client
- **Deployability**: Ready for Cloudflare Workers
- **Extensibility**: Easy to add new tools
- **Reliability**: Comprehensive error handling
- **Performance**: Edge deployment, efficient bundling

This architecture balances simplicity for initial development with the ability to scale and extend as requirements grow.

