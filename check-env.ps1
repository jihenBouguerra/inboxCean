# ============================================================
#  InboxClean -- Pre-flight check
#  Run this before docker-compose up to catch config issues
# ============================================================

$errors   = @()
$warnings = @()
$ok       = @()

function Pass($msg)  { $script:ok       += $msg }
function Warn($msg)  { $script:warnings += $msg }
function Fail($msg)  { $script:errors   += $msg }

Write-Host ""
Write-Host "  InboxClean -- Pre-flight Check" -ForegroundColor Cyan
Write-Host "  ==============================" -ForegroundColor Cyan
Write-Host ""

# 1. Docker installed
$dockerCmd = Get-Command docker -ErrorAction SilentlyContinue
if (-not $dockerCmd) {
    Fail "Docker is not installed or not in PATH. Install from https://www.docker.com/products/docker-desktop/"
} else {
    Pass "Docker CLI found: $($dockerCmd.Source)"
}

# 2. Docker daemon running
if ($dockerCmd) {
    $dockerInfo = docker info 2>&1
    if ($LASTEXITCODE -ne 0) {
        Fail "Docker daemon is not running. Start Docker Desktop and try again."
    } else {
        Pass "Docker daemon is running"
    }
}

# 3. docker compose v2
$composeCheck = docker compose version 2>&1
if ($LASTEXITCODE -ne 0) {
    Fail "docker compose (v2 plugin) not found. Update Docker Desktop."
} else {
    Pass "docker compose v2 found"
}

# 4. .env file exists
$envFile = Join-Path $PSScriptRoot ".env"
if (-not (Test-Path $envFile)) {
    Fail ".env file not found. Run: Copy-Item .env.example .env  -- then fill in the values."
} else {
    Pass ".env file exists"

    $env = @{}
    Get-Content $envFile | ForEach-Object {
        if ($_ -match '^\s*([^#=]+?)\s*=\s*(.*)\s*$') {
            $env[$Matches[1]] = $Matches[2].Trim('"').Trim("'")
        }
    }

    # 5. GOOGLE_CLIENT_ID
    $clientId = $env['GOOGLE_CLIENT_ID']
    if ([string]::IsNullOrWhiteSpace($clientId)) {
        Fail "GOOGLE_CLIENT_ID is missing in .env"
    } elseif ($clientId -notmatch '\.apps\.googleusercontent\.com$') {
        Fail "GOOGLE_CLIENT_ID looks invalid (must end with .apps.googleusercontent.com). Got: $clientId"
    } else {
        Pass "GOOGLE_CLIENT_ID looks valid"
    }

    # 6. GOOGLE_CLIENT_SECRET
    $clientSecret = $env['GOOGLE_CLIENT_SECRET']
    if ([string]::IsNullOrWhiteSpace($clientSecret)) {
        Fail "GOOGLE_CLIENT_SECRET is missing in .env"
    } elseif ($clientSecret -notmatch '^GOCSPX-') {
        Warn "GOOGLE_CLIENT_SECRET does not start with GOCSPX- -- double-check it is correct"
    } else {
        Pass "GOOGLE_CLIENT_SECRET looks valid"
    }

    # 7. SESSION_SECRET
    $sessionSecret = $env['SESSION_SECRET']
    if ([string]::IsNullOrWhiteSpace($sessionSecret) -or $sessionSecret -match 'replace_with') {
        Fail "SESSION_SECRET is not set. Generate with: openssl rand -hex 32"
    } elseif ($sessionSecret.Length -lt 32) {
        Fail "SESSION_SECRET is too short ($($sessionSecret.Length) chars, need >= 32)"
    } else {
        Pass "SESSION_SECRET is set ($($sessionSecret.Length) chars)"
    }

    # 8. TOKEN_ENCRYPTION_KEY
    $tokenKey = $env['TOKEN_ENCRYPTION_KEY']
    if ([string]::IsNullOrWhiteSpace($tokenKey) -or $tokenKey -match 'replace_with') {
        Fail "TOKEN_ENCRYPTION_KEY is not set. Generate with: openssl rand -hex 32"
    } elseif ($tokenKey.Length -ne 64) {
        Fail "TOKEN_ENCRYPTION_KEY must be exactly 64 hex chars (got $($tokenKey.Length))"
    } elseif ($tokenKey -notmatch '^[0-9a-fA-F]{64}$') {
        Fail "TOKEN_ENCRYPTION_KEY must contain only hex characters (0-9, a-f)"
    } else {
        Pass "TOKEN_ENCRYPTION_KEY is set and correct length"
    }

    # 9. GOOGLE_CALLBACK_URL
    $callbackUrl = $env['GOOGLE_CALLBACK_URL']
    if ([string]::IsNullOrWhiteSpace($callbackUrl)) {
        Warn "GOOGLE_CALLBACK_URL not set -- defaulting to http://localhost:3001/auth/callback"
    } elseif ($callbackUrl -ne 'http://localhost:3001/auth/callback') {
        Warn "GOOGLE_CALLBACK_URL is '$callbackUrl' -- make sure this matches Google Cloud Console"
    } else {
        Pass "GOOGLE_CALLBACK_URL: $callbackUrl"
    }

    # 10. VITE_API_URL
    $viteUrl = $env['VITE_API_URL']
    if ([string]::IsNullOrWhiteSpace($viteUrl)) {
        Warn "VITE_API_URL not set -- frontend will not know where to reach the backend"
    } else {
        Pass "VITE_API_URL: $viteUrl"
    }
}

# 11. Ports 3000 and 3001 free
foreach ($port in @(3000, 3001)) {
    $used = netstat -ano 2>$null | Select-String ":$port\s" | Where-Object { $_ -match 'LISTENING' }
    if ($used) {
        Warn "Port $port is already in use -- docker-compose may fail to bind"
    } else {
        Pass "Port $port is free"
    }
}

# 12. docker-compose.yml present
if (-not (Test-Path (Join-Path $PSScriptRoot "docker-compose.yml"))) {
    Fail "docker-compose.yml not found in project root"
} else {
    Pass "docker-compose.yml found"
}

# Summary
Write-Host ""
foreach ($msg in $ok)       { Write-Host "  [PASS] $msg" -ForegroundColor Green }
if ($warnings.Count -gt 0)  { Write-Host "" }
foreach ($msg in $warnings) { Write-Host "  [WARN] $msg" -ForegroundColor Yellow }
if ($errors.Count -gt 0) {
    Write-Host ""
    foreach ($msg in $errors) { Write-Host "  [FAIL] $msg" -ForegroundColor Red }
    Write-Host ""
    Write-Host "  Fix the above errors before running docker-compose up." -ForegroundColor Red
    Write-Host ""
    exit 1
}

Write-Host ""
if ($warnings.Count -gt 0) {
    Write-Host "  All checks passed (with $($warnings.Count) warning(s))." -ForegroundColor Yellow
} else {
    Write-Host "  All checks passed! You are good to go." -ForegroundColor Green
}
Write-Host ""

$launch = Read-Host "  Start the app now? (docker-compose up --build) [y/N]"
if ($launch -eq 'y' -or $launch -eq 'Y') {
    Write-Host ""
    Push-Location $PSScriptRoot
    docker compose up --build
    Pop-Location
}