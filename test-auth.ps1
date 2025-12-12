# Auth API Test Script
# Run this script to test all authentication endpoints

$API_BASE = "http://localhost:3001/api"
$TEST_EMAIL = "test@example.com"
$TEST_PASSWORD = "testpassword123"

# Color functions for output
function Write-Success { param($msg) Write-Host "[PASS] $msg" -ForegroundColor Green }
function Write-Fail { param($msg) Write-Host "[FAIL] $msg" -ForegroundColor Red }
function Write-Info { param($msg) Write-Host "[INFO] $msg" -ForegroundColor Cyan }

Write-Host "`n========================================" -ForegroundColor Yellow
Write-Host "  Bug Tracker Auth API Tests" -ForegroundColor Yellow
Write-Host "========================================`n" -ForegroundColor Yellow

# ============================================================================
# Test 1: Register new user
# ============================================================================
Write-Info "Test 1: Register new user"

$registerBody = @{
    email = $TEST_EMAIL
    password = $TEST_PASSWORD
} | ConvertTo-Json

try {
    $registerResponse = Invoke-RestMethod -Uri "$API_BASE/auth/register" `
        -Method POST `
        -ContentType "application/json" `
        -Body $registerBody `
        -SessionVariable session
    
    if ($registerResponse.accessToken -and $registerResponse.user) {
        Write-Success "Registration successful - User ID: $($registerResponse.user.id)"
        $accessToken = $registerResponse.accessToken
    } else {
        Write-Fail "Registration response missing expected fields"
    }
} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    if ($statusCode -eq 409) {
        Write-Info "User already exists (expected if running test again)"
        
        # Try to login instead
        Write-Info "Attempting login instead..."
        $loginBody = @{
            email = $TEST_EMAIL
            password = $TEST_PASSWORD
        } | ConvertTo-Json
        
        try {
            $loginResponse = Invoke-RestMethod -Uri "$API_BASE/auth/login" `
                -Method POST `
                -ContentType "application/json" `
                -Body $loginBody `
                -SessionVariable session
            
            $accessToken = $loginResponse.accessToken
            Write-Success "Login successful"
        } catch {
            Write-Fail "Login failed: $($_.Exception.Message)"
            exit 1
        }
    } else {
        Write-Fail "Registration failed: $($_.Exception.Message)"
        exit 1
    }
}

# ============================================================================
# Test 2: Access protected endpoint with token
# ============================================================================
Write-Info "Test 2: Access protected endpoint with valid token"

try {
    $headers = @{
        "Authorization" = "Bearer $accessToken"
    }
    
    $issuesResponse = Invoke-RestMethod -Uri "$API_BASE/issues" `
        -Method GET `
        -Headers $headers
    
    Write-Success "Protected endpoint accessible - Found $($issuesResponse.Count) issues"
} catch {
    Write-Fail "Protected endpoint failed: $($_.Exception.Message)"
}

# ============================================================================
# Test 3: Access protected endpoint without token
# ============================================================================
Write-Info "Test 3: Access protected endpoint without token (should fail)"

try {
    $issuesResponse = Invoke-RestMethod -Uri "$API_BASE/issues" `
        -Method GET
    
    Write-Fail "Should have returned 401 Unauthorized"
} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    if ($statusCode -eq 401) {
        Write-Success "Correctly returned 401 Unauthorized"
    } else {
        Write-Fail "Unexpected status code: $statusCode"
    }
}

# ============================================================================
# Test 4: Create issue with auth
# ============================================================================
Write-Info "Test 4: Create issue with authentication"

$issueBody = @{
    title = "Test Issue from Auth Script"
    description = "This issue was created by the test script"
    status = "open"
} | ConvertTo-Json

try {
    $headers = @{
        "Authorization" = "Bearer $accessToken"
    }
    
    $createResponse = Invoke-RestMethod -Uri "$API_BASE/issues" `
        -Method POST `
        -ContentType "application/json" `
        -Headers $headers `
        -Body $issueBody
    
    Write-Success "Issue created - ID: $($createResponse.id)"
    $testIssueId = $createResponse.id
} catch {
    Write-Fail "Create issue failed: $($_.Exception.Message)"
}

# ============================================================================
# Test 5: Refresh token
# ============================================================================
Write-Info "Test 5: Refresh token"

try {
    $refreshResponse = Invoke-RestMethod -Uri "$API_BASE/auth/refresh" `
        -Method POST `
        -WebSession $session
    
    if ($refreshResponse.accessToken) {
        Write-Success "Token refreshed successfully"
        $accessToken = $refreshResponse.accessToken
    } else {
        Write-Fail "Refresh response missing access token"
    }
} catch {
    Write-Fail "Token refresh failed: $($_.Exception.Message)"
}

# ============================================================================
# Test 6: Get current user
# ============================================================================
Write-Info "Test 6: Get current user (/auth/me)"

try {
    $headers = @{
        "Authorization" = "Bearer $accessToken"
    }
    
    $meResponse = Invoke-RestMethod -Uri "$API_BASE/auth/me" `
        -Method GET `
        -Headers $headers
    
    Write-Success "Got user info - Email: $($meResponse.email)"
} catch {
    Write-Fail "Get user failed: $($_.Exception.Message)"
}

# ============================================================================
# Test 7: Logout
# ============================================================================
Write-Info "Test 7: Logout"

try {
    $logoutResponse = Invoke-RestMethod -Uri "$API_BASE/auth/logout" `
        -Method POST `
        -WebSession $session
    
    Write-Success "Logout successful"
} catch {
    Write-Fail "Logout failed: $($_.Exception.Message)"
}

# ============================================================================
# Test 8: Verify token is invalid after logout
# ============================================================================
Write-Info "Test 8: Verify old token is still invalid (access token expires separately)"

# Note: The access token is still technically valid until it expires (15 min)
# But the refresh token should be invalidated
try {
    $refreshResponse = Invoke-RestMethod -Uri "$API_BASE/auth/refresh" `
        -Method POST `
        -WebSession $session
    
    Write-Fail "Refresh should have failed after logout"
} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    if ($statusCode -eq 401) {
        Write-Success "Refresh correctly fails after logout"
    } else {
        Write-Fail "Unexpected status code: $statusCode"
    }
}

# ============================================================================
# Test 9: Test rate limiting (optional - comment out if not needed)
# ============================================================================
Write-Info "Test 9: Rate limiting (sending 12 rapid requests)"

$rateLimitHit = $false
for ($i = 1; $i -le 12; $i++) {
    try {
        $badLoginBody = @{
            email = "nonexistent$i@example.com"
            password = "wrongpassword"
        } | ConvertTo-Json
        
        Invoke-RestMethod -Uri "$API_BASE/auth/login" `
            -Method POST `
            -ContentType "application/json" `
            -Body $badLoginBody | Out-Null
    } catch {
        $statusCode = $_.Exception.Response.StatusCode.value__
        if ($statusCode -eq 429) {
            Write-Success "Rate limiting triggered on request $i"
            $rateLimitHit = $true
            break
        }
    }
}

if (-not $rateLimitHit) {
    Write-Info "Rate limit not hit (may need more requests or different window)"
}

# ============================================================================
# Summary
# ============================================================================
Write-Host "`n========================================" -ForegroundColor Yellow
Write-Host "  Tests Complete!" -ForegroundColor Yellow
Write-Host "========================================`n" -ForegroundColor Yellow

Write-Host "Manual testing checklist:" -ForegroundColor Cyan
Write-Host "  [ ] Register a new user in the browser"
Write-Host "  [ ] Login with the new user"
Write-Host "  [ ] Create some issues"
Write-Host "  [ ] Logout"
Write-Host "  [ ] Register a second user"
Write-Host "  [ ] Verify second user cannot see first user's issues"
Write-Host "  [ ] Test session expiry (wait 15+ min or modify token expiry)"
Write-Host ""
