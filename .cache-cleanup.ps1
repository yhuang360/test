# Script to clean Next.js cache and resolve pack restoration issues
# Run this if you encounter "Caching failed for pack" errors

Write-Host "Cleaning Next.js cache..." -ForegroundColor Yellow

# Remove .next directory
if (Test-Path .next) {
    Write-Host "Removing .next directory..." -ForegroundColor Yellow
    Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
    Write-Host "✓ Removed .next directory" -ForegroundColor Green
} else {
    Write-Host "✓ .next directory does not exist" -ForegroundColor Green
}

# Remove node_modules/.cache if it exists
if (Test-Path node_modules\.cache) {
    Write-Host "Removing node_modules/.cache..." -ForegroundColor Yellow
    Remove-Item -Recurse -Force node_modules\.cache -ErrorAction SilentlyContinue
    Write-Host "✓ Removed node_modules/.cache" -ForegroundColor Green
}

Write-Host "`nCache cleanup complete!" -ForegroundColor Green
Write-Host "You can now restart your dev server with: npm run dev" -ForegroundColor Cyan


