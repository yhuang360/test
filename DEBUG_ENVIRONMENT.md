# Debugging Environment Issues

If your UI shows "Provider: ⚠️ Mock" but your server logs say "OpenAI", you likely have an environment mismatch.

## Quick Check

Look at the browser console after generating candidates. You should see:
```
[Brainstorm UI] Environment check: {
  envHasKey: true/false,
  providerName: "OpenAIProvider" | "MockLLMProvider",
  nodeEnv: "development",
  currentUrl: "http://localhost:3000"
}
```

## Problem: `envHasKey: false`

This means the server handling your request **does not have** `OPENAI_API_KEY` in its environment, even if another terminal/server does.

## Common Causes & Fixes

### 1. Multiple Dev Servers Running

**Symptoms:**
- Terminal shows server on port 3000
- Browser is on port 3001 (or vice versa)
- Different ports = different processes = different env vars

**Fix on Windows (PowerShell):**

```powershell
# Check what's running on common ports
netstat -ano | findstr ":3000"
netstat -ano | findstr ":3001"

# Kill all Node processes (nuclear option)
Get-Process -Name node -ErrorAction SilentlyContinue | Stop-Process -Force

# Then restart single server
npm run dev
```

**Fix on Mac/Linux:**

```bash
# Check what's running
lsof -i :3000
lsof -i :3001

# Kill processes
kill -9 $(lsof -t -i :3000)
kill -9 $(lsof -t -i :3001)

# Then restart single server
npm run dev
```

### 2. Browser Hitting Wrong Port

**Check:**
1. Look at browser address bar: `http://localhost:???`
2. Check terminal output: `ready - started server on 0.0.0.0:???`
3. Make sure they match!

**Fix:**
- Close all browser tabs
- Stop all dev servers
- Start ONE server: `npm run dev`
- Open browser to the port shown in terminal

### 3. Server Not Restarted After Adding .env.local

**Symptoms:**
- You just added `OPENAI_API_KEY` to `.env.local`
- But server was already running
- Next.js doesn't reload env vars automatically

**Fix:**
1. Stop the dev server (Ctrl+C)
2. Verify `.env.local` exists and has the key
3. Start server again: `npm run dev`
4. Check logs: `[LLMFactory] OPENAI_API_KEY present? true`

### 4. .env.local in Wrong Location

**Check:**
- `.env.local` should be in project root (same level as `package.json`)
- Not in `app/`, not in `src/`, not in subdirectories

**Fix:**
```
your-project/
├── .env.local          ← HERE
├── package.json
├── app/
├── providers/
└── ...
```

### 5. Vercel/Deployment Without Env Vars

**Symptoms:**
- Working locally but failing on Vercel/deployment
- `envHasKey: false` in deployed environment

**Fix:**
- Add `OPENAI_API_KEY` to your deployment platform's environment variables
- For Vercel: Project Settings → Environment Variables
- Redeploy after adding

## Step-by-Step Debug Process

1. **Check browser console** after generating candidates
   - Look for `[Brainstorm UI] Environment check`
   - Note the `envHasKey` value

2. **Check server terminal** when starting
   - Should see: `[LLMFactory] OPENAI_API_KEY present? true`
   - Should see: `[LLMFactory] Using provider: OpenAIProvider`

3. **If they don't match:**
   ```powershell
   # Windows: Kill all Node processes
   Get-Process -Name node -ErrorAction SilentlyContinue | Stop-Process -Force
   
   # Verify .env.local exists
   Test-Path .env.local
   
   # Verify it has the key
   Get-Content .env.local | Select-String "OPENAI_API_KEY"
   
   # Restart server
   npm run dev
   ```

4. **Check Network tab in browser**
   - Look at the actual request URL
   - Should match your terminal output

5. **Verify response includes debug info:**
   - Network tab → Response → Should see `envHasKey: true`

## Quick Test

Add this temporary log to verify:

```typescript
// In app/api/brainstorm/route.ts (already added)
return NextResponse.json({
  candidates,
  providerUsed: isOpenAI ? 'openai' : 'mock',
  candidateCount: candidates.length,
  envHasKey: !!process.env.OPENAI_API_KEY,  // ← Check this in response
  providerName,                              // ← Should be "OpenAIProvider"
})
```

Then check:
- Browser console logs
- Network tab → Response body
- Server terminal logs

All should agree on which provider is being used!


