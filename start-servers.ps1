# PowerShell script to start both the translation server and Vite dev server

Write-Host "Starting Shareable Notes Application..." -ForegroundColor Green

# Kill any existing node processes on ports 3001 and 5173
Write-Host "`nCleaning up existing processes..." -ForegroundColor Yellow
Get-Process node -ErrorAction SilentlyContinue | Where-Object {
    $_.MainWindowTitle -like "*3001*" -or $_.MainWindowTitle -like "*5173*"
} | Stop-Process -Force -ErrorAction SilentlyContinue

# Wait a moment for cleanup
Start-Sleep -Seconds 1

# Start translation server in background
Write-Host "`nStarting Translation Server on port 3001..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "node server.js" -WindowStyle Minimized

# Wait for server to initialize
Start-Sleep -Seconds 2

# Start Vite dev server
Write-Host "Starting Vite Dev Server on port 5173..." -ForegroundColor Cyan
Write-Host "`nBoth servers are starting up!" -ForegroundColor Green
Write-Host "Translation Server: http://127.0.0.1:3001" -ForegroundColor White
Write-Host "Web Application: http://127.0.0.1:5173" -ForegroundColor White
Write-Host "`nPress Ctrl+C to stop the Vite server (Translation server runs in separate window)" -ForegroundColor Yellow

npm run dev
