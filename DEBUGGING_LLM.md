# Debugging LLM Integration Checklist

Use this checklist to verify the LLM integration is working correctly.

## 1. Verify `/api/llm/analyze-idea` Works Independently

**Test in Browser Console:**

```javascript
await fetch("/api/llm/analyze-idea", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    industry: "AI",
    ideaText: "A system that monitors industrial motors using vibration signals and predicts failures using adaptive thresholds and anomaly detection.",
    constraints: ["Low latency", "Runs on edge device"],
    targetUsers: ["Maintenance teams"],
    useCases: ["Predictive maintenance"],
    competitors: [{ name: "ExampleCo", product: "MotorSense", notes: "Basic vibration monitoring" }]
  })
}).then(r => r.json()).then(console.log)
```

**Expected Result:**
- `{ error: false, analysis: { ... } }`
- `analysis.novelHook` exists
- `analysis.implementationSketch` exists
- `analysis.potentialClaimElements` exists

**If this fails:**
- Check Network tab → Response for error details
- Check server logs for errors
- Verify `OPENAI_API_KEY` is set in `.env.local`
- Ensure server was restarted after adding env var

## 2. Verify Provider Factory Selection

**Check Server Logs:**

When you start the server or call the brainstorm API, you should see:

```
[Provider Factory] OPENAI_API_KEY present? true/false
[Provider Factory] LLM provider selected: OpenAIProvider / MockLLMProvider
```

**If you see MockLLMProvider but expect OpenAIProvider:**

1. Check `.env.local` contains: `OPENAI_API_KEY=sk-...`
2. Verify `.env.local` is at repo root (same level as `package.json`)
3. **Restart `npm run dev`** (Next.js doesn't always reload env vars)
4. Check env var name matches exactly: `OPENAI_API_KEY` (not `OPENAI_APIKEY`)

## 3. Verify Brainstorm Route Calls LLM

**Check Server Logs:**

When you click "Generate Candidates" on the brainstorm page, you should see:

```
[Brainstorm] Starting candidate generation for brief: <id>
[Brainstorm] LLM provider available: true/false
[Brainstorm] LLM provider type: OpenAIProvider / MockLLMProvider
[Brainstorm] LLM analysis received, converting to candidates
[Brainstorm] Generated <N> candidates
```

**If you see "LLM analysis failed, falling back to mock":**

- Check the error message in server logs
- Verify OpenAI API key is valid
- Check if you've hit rate limits
- Verify network connectivity to OpenAI API

## 4. Verify Brainstorm UI Handles Errors

**On the Brainstorm Page:**

1. Open browser DevTools Console
2. Click "Generate Candidates"
3. Check for any error messages
4. Check Network tab for the `/api/brainstorm` request

**Expected:**
- Request shows status 200
- Response contains `{ candidates: [...] }`
- Candidates array has items with `novelHook`, `implementationSketch`, etc.

**If you see errors:**
- Error message should appear in alert (we added proper error handling)
- Check console for detailed error logs
- Verify response structure matches expected format

## 5. Common Issues & Fixes

### Issue: "Missing OPENAI_API_KEY"

**Fix:**
- Add `OPENAI_API_KEY=sk-your-key-here` to `.env.local`
- Restart dev server: `npm run dev`

### Issue: "LLM provider selected: MockLLMProvider" (but you want OpenAI)

**Fix:**
- Check `.env.local` exists and has correct key
- Restart dev server
- Check provider factory logs to see why mock was selected

### Issue: "Schema validation failed"

**Fix:**
- Check server logs for validation error details
- The LLM might be returning invalid JSON
- Try the direct `/api/llm/analyze-idea` test to see raw response

### Issue: "No content from model"

**Fix:**
- Verify you're using the correct OpenAI API endpoint
- Check that `response_format: { type: 'json_object' }` is set
- Verify model supports JSON mode (gpt-4o-mini does)

### Issue: Rate Limits (429 errors)

**Fix:**
- Wait a minute and retry
- Check your OpenAI usage limits
- Consider implementing retry logic with exponential backoff

## 6. Quick Diagnostic Commands

**Check if env var is loaded:**

In your Next.js API route, temporarily add:
```typescript
console.log('OPENAI_API_KEY present?', !!process.env.OPENAI_API_KEY)
console.log('OPENAI_API_KEY length:', process.env.OPENAI_API_KEY?.length)
```

**Check provider selection:**

Already added to `providers/index.ts` - check server logs for:
```
[Provider Factory] OPENAI_API_KEY present? ...
[Provider Factory] LLM provider selected: ...
```

## 7. Testing Flow

1. **Test LLM route directly** (Step 1 above)
2. **Check provider selection** (Step 2 - server logs)
3. **Generate candidates** (Step 3 - brainstorm page)
4. **Verify output** (Check that candidates contain LLM-generated content, not mock)

## Success Indicators

✅ LLM route returns valid analysis  
✅ Provider factory selects OpenAIProvider  
✅ Brainstorm route logs show "LLM analysis received"  
✅ Candidates contain structured novelHook, implementationSketch from LLM  
✅ No "falling back to mock" warnings in logs


