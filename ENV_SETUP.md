# Environment Variables Setup Guide

## Quick Setup

1. **Open `.env.local`** in the root of your project
2. **Replace the placeholder values** with your actual API keys:

```bash
OPENAI_API_KEY=sk-your-actual-key-here
PATENTSVIEW_API_KEY=your-actual-key-here
```

## Important Rules

### ✅ Correct Format:
```bash
OPENAI_API_KEY=sk-abc123def456...
PATENTSVIEW_API_KEY=your-key-here
```

### ❌ Wrong Format (DO NOT USE):
```bash
OPENAI_API_KEY="sk-abc123"        # No quotes
OPENAI_API_KEY = sk-abc123        # No spaces around =
export OPENAI_API_KEY=sk-abc123   # No export keyword
OPENAI_API_KEY=sk-abc123;        # No semicolons
```

## Getting API Keys

### OpenAI API Key
1. Visit: https://platform.openai.com/api-keys
2. Sign in or create an account
3. Click "Create new secret key"
4. Copy the key (starts with `sk-`)
5. Paste into `.env.local` as: `OPENAI_API_KEY=sk-...`

### PatentsView API Key (Optional)
1. Visit: https://patentsview.org/apis/api-endpoint/patent#authentication
2. Request a key through their Help Center
3. Paste into `.env.local` as: `PATENTSVIEW_API_KEY=...`

## After Adding Keys

1. **Save the `.env.local` file**
2. **Restart your dev server:**
   ```bash
   # Stop the current server (Ctrl+C)
   npm run dev
   ```
3. **Verify it's working:**
   - Check server logs for: `[Provider Factory] OPENAI_API_KEY present? true`
   - Check server logs for: `[Provider Factory] LLM provider selected: OpenAIProvider`

## Security Notes

- ✅ `.env.local` is already in `.gitignore` - it won't be committed
- ✅ Never share your API keys
- ✅ Never commit `.env.local` to version control
- ✅ Use different keys for development and production

## Troubleshooting

**Problem:** Server still uses mock provider after adding key

**Solution:**
1. Verify `.env.local` is in the project root (same level as `package.json`)
2. Check there are no quotes or spaces around the `=` sign
3. **Restart the dev server** (Next.js doesn't always reload env vars automatically)
4. Check server logs for provider selection messages

**Problem:** "Missing OPENAI_API_KEY" error

**Solution:**
1. Verify the key is in `.env.local` (not `.env`)
2. Check the key starts with `sk-` for OpenAI
3. Ensure no extra spaces or characters
4. Restart dev server


