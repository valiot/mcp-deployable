# Deployment Guide

This guide walks you through deploying the GitHub MCP Server to Cloudflare Workers.

## Prerequisites

1. **Cloudflare Account**
   - Sign up at https://dash.cloudflare.com/sign-up

2. **Wrangler CLI**
   ```bash
   npm install -g wrangler
   ```

3. **GitHub Personal Access Token**
   - Create at https://github.com/settings/tokens
   - Required scopes: `repo`, `read:org`

## Step-by-Step Deployment

### 1. Authenticate with Cloudflare

```bash
wrangler login
```

This will open a browser window to authenticate.

### 2. Build the Worker

```bash
npm run build:worker
```

This creates an optimized bundle at `dist/worker.js` compatible with Cloudflare Workers runtime.

### 3. Set Environment Variables

Store your GitHub token securely:

```bash
wrangler secret put GITHUB_TOKEN
```

When prompted, paste your GitHub Personal Access Token.

### 4. Deploy

```bash
npm run deploy
```

Or directly with wrangler:

```bash
wrangler deploy
```

You'll see output like:

```
✨  Built successfully!
🌎  Uploading...
✨  Success! Deployed to https://github-mcp-server.your-subdomain.workers.dev
```

### 5. Test the Deployment

Test the health endpoint:

```bash
curl https://github-mcp-server.your-subdomain.workers.dev/health
```

Expected response:

```json
{
  "status": "healthy",
  "service": "github-mcp-server",
  "version": "0.1.0"
}
```

### 6. Test a Tool

```bash
curl -X POST https://github-mcp-server.your-subdomain.workers.dev/invoke \
  -H "Content-Type: application/json" \
  -d '{
    "tool": "list_prs",
    "arguments": {
      "owner": "modelcontextprotocol",
      "repo": "typescript-sdk",
      "state": "open",
      "per_page": 5
    }
  }'
```

## Environment Configuration

### Development Environment

Edit `wrangler.toml` to add a development environment:

```toml
[env.dev]
name = "github-mcp-server-dev"
```

Deploy to dev:

```bash
wrangler deploy --env dev
```

### Production Environment

```toml
[env.production]
name = "github-mcp-server-prod"
```

Deploy to production:

```bash
wrangler deploy --env production
```

Set production secrets:

```bash
wrangler secret put GITHUB_TOKEN --env production
```

## Custom Domain

### 1. Add Custom Domain in Cloudflare Dashboard

1. Go to Workers & Pages
2. Select your worker
3. Go to Settings → Triggers
4. Add Custom Domain
5. Enter your domain (e.g., `mcp.yourdomain.com`)

### 2. Update wrangler.toml

```toml
[env.production]
name = "github-mcp-server-prod"
routes = [
  { pattern = "mcp.yourdomain.com/*", custom_domain = true }
]
```

## Monitoring

### View Logs

Real-time logs:

```bash
wrangler tail
```

Filter by environment:

```bash
wrangler tail --env production
```

### Analytics

View analytics in Cloudflare Dashboard:
1. Go to Workers & Pages
2. Select your worker
3. View Analytics tab

## Rate Limiting

GitHub API has rate limits:
- **Authenticated**: 5,000 requests/hour
- **Unauthenticated**: 60 requests/hour

The server uses authenticated requests, so you have 5,000 requests/hour.

To check your rate limit:

```bash
curl -H "Authorization: token YOUR_TOKEN" \
  https://api.github.com/rate_limit
```

## Updating the Worker

After making changes:

```bash
# Build and deploy in one command
npm run build:worker && wrangler deploy
```

Or use the shortcut:

```bash
npm run deploy
```

## Rollback

View previous deployments:

```bash
wrangler deployments list
```

Rollback to a previous deployment:

```bash
wrangler rollback --message "Rolling back due to issue"
```

## Cost

Cloudflare Workers Free Plan includes:
- 100,000 requests/day
- 10 ms CPU time per request

For most use cases, the free plan is sufficient. Check current pricing at:
https://developers.cloudflare.com/workers/platform/pricing/

## Security Best Practices

1. **Token Rotation**
   - Regularly rotate GitHub tokens
   - Update with: `wrangler secret put GITHUB_TOKEN`

2. **Access Control**
   - Use Cloudflare Access to restrict who can call your worker
   - Add authentication middleware if needed

3. **Rate Limiting**
   - Consider adding rate limiting to your worker
   - Use Cloudflare Rate Limiting rules

4. **Monitoring**
   - Set up alerts for errors
   - Monitor usage patterns

## Troubleshooting

### Error: "GITHUB_TOKEN not configured"

Make sure you've set the secret:

```bash
wrangler secret put GITHUB_TOKEN
```

### Error: "Module not found"

Rebuild the worker:

```bash
npm run build:worker
```

### Error: "Exceeded CPU time limit"

Optimize your queries or upgrade to Workers Paid plan.

### CORS Issues

The worker includes CORS headers by default. If you need to restrict origins, update `src/worker.ts`:

```typescript
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': 'https://yourdomain.com',
  // ...
};
```

## Advanced Configuration

### Use KV Storage

Store cache or configuration:

1. Create KV namespace:
   ```bash
   wrangler kv:namespace create "GITHUB_CACHE"
   ```

2. Add to `wrangler.toml`:
   ```toml
   [[kv_namespaces]]
   binding = "GITHUB_CACHE"
   id = "your-namespace-id"
   ```

3. Use in worker:
   ```typescript
   await env.GITHUB_CACHE.put(key, value);
   const value = await env.GITHUB_CACHE.get(key);
   ```

### Use Durable Objects

For stateful operations or rate limiting:

1. Define Durable Object in `src/worker.ts`
2. Add to `wrangler.toml`:
   ```toml
   [[durable_objects.bindings]]
   name = "RATE_LIMITER"
   class_name = "RateLimiter"
   ```

## Support

For deployment issues:
- Cloudflare Workers Docs: https://developers.cloudflare.com/workers/
- Wrangler Docs: https://developers.cloudflare.com/workers/wrangler/
- Community Discord: https://discord.gg/cloudflaredev

