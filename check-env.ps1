# PowerShell script to check environment and kill duplicate Node processes

Write-Host "=== Environment Check ===" -ForegroundColor Cyan
Write-Host ""

# Check if .env.local exists
if (Test-Path .env.local) {
    Write-Host "✓ .env.local exists" -ForegroundColor Green
    $hasKey = Get-Content .env.local | Select-String "OPENAI_API_KEY"
    if ($hasKey) {
        Write-Host "✓ OPENAI_API_KEY found in .env.local" -ForegroundColor Green
        $keyLength = ($hasKey -split '=')[1].Trim().Length
        Write-Host "  Key length: $keyLength characters" -ForegroundColor Gray
    } else {
        Write-Host "✗ OPENAI_API_KEY NOT found in .env.local" -ForegroundColor Red
    }
} else {
    Write-Host "✗ .env.local does NOT exist" -ForegroundColor Red
}

Write-Host ""
Write-Host "=== Running Node Processes ===" -ForegroundColor Cyan
$nodeProcesses = Get-Process -Name node -ErrorAction SilentlyContinue
if ($nodeProcesses) {
    $nodeProcesses | ForEach-Object {
        Write-Host "PID: $($_.Id) - Path: $($_.Path)" -ForegroundColor Yellow
    }
} else {
    Write-Host "No Node processes running" -ForegroundColor Green
}

Write-Host ""
Write-Host "=== Port Usage ===" -ForegroundColor Cyan
$ports = @(3000, 3001, 3002)
foreach ($port in $ports) {
    $listening = netstat -ano | findstr ":$port.*LISTENING"
    if ($listening) {
        $pid = ($listening -split '\s+')[-1]
        Write-Host "Port $port : LISTENING (PID: $pid)" -ForegroundColor Yellow
    } else {
        Write-Host "Port $port : Available" -ForegroundColor Green
    }
}

Write-Host ""
Write-Host "=== Recommendations ===" -ForegroundColor Cyan
if ($nodeProcesses.Count -gt 1) {
    Write-Host "⚠️  Multiple Node processes detected!" -ForegroundColor Yellow
    Write-Host "   This can cause environment variable issues." -ForegroundColor Yellow
    Write-Host ""
    Write-Host "To fix:" -ForegroundColor White
    Write-Host "  1. Stop all dev servers (Ctrl+C in terminals)" -ForegroundColor White
    Write-Host "  2. Run: Get-Process -Name node | Stop-Process -Force" -ForegroundColor White
    Write-Host "  3. Restart: npm run dev" -ForegroundColor White
} else {
    Write-Host "✓ Single Node process - looks good!" -ForegroundColor Green
}

Write-Host ""
Write-Host "Press any key to continue..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")


