# Provider Selection Fix

## Problem

The factory was defaulting `LLM_PROVIDER` to `'mock'` if not set, which meant:
- Even if `OPENAI_API_KEY` was present, it would use mock if `LLM_PROVIDER` wasn't explicitly set to `'openai'`
- Environment overrides like `USE_MOCK_LLM=true` weren't being checked
- No clear logging showed WHY a provider was selected

## Solution

Fixed the provider factory to enforce clear priority order:

### Priority Order (for LLM Provider)

1. **Explicit `LLM_PROVIDER` env var override** (if set)
   - `LLM_PROVIDER=openai` → Use OpenAI (if key present)
   - `LLM_PROVIDER=mock` → Force mock (even if key present)

2. **`USE_MOCK_LLM=true` override** (if set)
   - Forces mock provider regardless of API key

3. **Auto-detect based on `OPENAI_API_KEY`** (if no overrides)
   - Key present → Use OpenAI
   - No key → Use mock

4. **Fallback to mock** (if all else fails)

### Changes Made

1. **`providers/index.ts`**:
   - Changed `PROVIDER_ENV.LLM` to not default to `'mock'` (now `undefined` if not set)
   - Added check for `USE_MOCK_LLM` environment variable
   - Added detailed logging with selection reason
   - Exported `getLLMProviderReason()` for debugging

2. **`app/api/brainstorm/route.ts`**:
   - Added `providerReason` to API response
   - Enhanced logging to show selection reason

3. **`app/projects/[id]/brainstorm/page.tsx`**:
   - Enhanced console warnings to show provider reason
   - Added detection for environment override issues

## How to Debug

### Server Terminal Logs

When the server starts, you'll see:
```
[LLMFactory] OPENAI_API_KEY present? true/false
[LLMFactory] LLM_PROVIDER env: openai / mock / (not set)
[LLMFactory] USE_MOCK_LLM env: true / (not set)
[LLMFactory] Using provider: OpenAIProvider / MockLLMProvider
[LLMFactory] Reason: key present (auto-detect) / env override (mock) / ...
```

### Browser Console

After generating candidates, check for:
```javascript
[Brainstorm UI] Environment check: {
  envHasKey: true/false,
  providerName: "OpenAIProvider" | "MockLLMProvider",
  providerReason: "key present (auto-detect)" | "env override (mock)" | ...,
  ...
}
```

### API Response

Check Network tab → Response:
```json
{
  "candidates": [...],
  "providerUsed": "openai" | "mock",
  "providerReason": "key present (auto-detect)" | "env override (mock)" | ...,
  "envHasKey": true/false,
  ...
}
```

## Common Issues

### Issue: UI shows Mock but API key is present

**Check server logs for:**
- `[LLMFactory] Reason: env override (mock)` → `LLM_PROVIDER=mock` or `USE_MOCK_LLM=true` is set
- `[LLMFactory] Reason: no key (fallback)` → API key not loaded in runtime

**Fix:**
1. Check `.env.local` for `LLM_PROVIDER=mock` or `USE_MOCK_LLM=true` and remove them
2. Restart server after changing `.env.local`
3. Verify correct server is running (no duplicate processes)

### Issue: Provider reason shows "env override (mock)"

**Cause:** `LLM_PROVIDER=mock` or `USE_MOCK_LLM=true` is forcing mock

**Fix:**
```bash
# Check .env.local
cat .env.local | grep -E "LLM_PROVIDER|USE_MOCK"

# Remove override lines if present:
# LLM_PROVIDER=mock  ← Remove this
# USE_MOCK_LLM=true  ← Remove this

# Restart server
npm run dev
```

### Issue: Provider reason shows "no key (fallback)"

**Cause:** `OPENAI_API_KEY` not found in runtime environment

**Fix:**
1. Verify `.env.local` exists and contains `OPENAI_API_KEY=sk-...`
2. Check if multiple servers are running on different ports
3. Ensure browser is hitting the correct port
4. Restart server completely

## Environment Variables

### `.env.local` (should have):
```bash
OPENAI_API_KEY=sk-...
PATENTSVIEW_API_KEY=...
```

### `.env.local` (should NOT have, unless you want to override):
```bash
# These will force mock provider:
LLM_PROVIDER=mock
USE_MOCK_LLM=true

# This will force OpenAI (if key present):
LLM_PROVIDER=openai
```

## Testing

1. **Test auto-detect (recommended):**
   - Remove `LLM_PROVIDER` and `USE_MOCK_LLM` from `.env.local`
   - Set `OPENAI_API_KEY=sk-...`
   - Should see: `Reason: key present (auto-detect)`

2. **Test explicit override:**
   - Set `LLM_PROVIDER=openai` in `.env.local`
   - Should see: `Reason: env override (openai)`

3. **Test mock override:**
   - Set `USE_MOCK_LLM=true` in `.env.local`
   - Should see: `Reason: USE_MOCK_LLM=true override`

