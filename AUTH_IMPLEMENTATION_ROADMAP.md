# Auth Implementation Roadmap
## Multi-User SaaS Conversion Plan

**Status**: � Completed  
**Created**: December 11, 2025  
**Completed**: December 11, 2025  
**Estimated Time**: 6-8 hours

---

## 🎯 Objective
Convert single-user bug tracker into multi-user SaaS product with JWT authentication, refresh tokens, and complete user isolation.

---

## 📋 Technical Decisions (Locked In)

### Security & Tokens
- **Access Token**: 15 minutes, stored in memory (React state)
- **Refresh Token**: 7 days, httpOnly cookie
- **Refresh Token Storage**: Database (enables logout/revocation)
- **Password Hashing**: bcrypt (industry standard)
- **Password Requirements**: Minimum 8 characters
- **Rate Limiting**: 10 attempts per 15 minutes on auth endpoints

### Data Strategy
- **Migration**: Fresh start (delete existing migrations)
- **Existing Data**: Clean slate (no legacy issues)
- **User Isolation**: All queries use `where { userId }`

### UX Flow
- **Registration**: Register → Auto-login → Dashboard
- **Session Expiry**: Auto-redirect to login with toast message
- **Auth UI**: Simple form (minimal MVP)
- **Routes**: Keep existing structure, add auth middleware

### Architecture
- **Role System**: Single role (`user`) for now
- **API Routes**: Protect existing `/api/issues` endpoints
- **Backend Pattern**: Controllers → Services → Repositories (maintain layers)

---

## 🗺️ Implementation Phases

### **Phase 1: Database Schema & Models** (Est. 1 hour)

#### 1.1 Update Prisma Schema
```prisma
model User {
  id           String   @id @default(uuid())
  email        String   @unique
  passwordHash String
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
  
  issues       Issue[]
  refreshTokens RefreshToken[]
  
  @@index([email])
}

model RefreshToken {
  id        String   @id @default(uuid())
  token     String   @unique
  userId    String
  expiresAt DateTime
  createdAt DateTime @default(now())
  
  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@index([token])
  @@index([userId])
}

model Issue {
  id          String   @id @default(uuid())
  title       String
  description String?
  status      String
  userId      String   // NEW: Owner of this issue
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  
  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@index([status])
  @@index([userId])  // NEW: For efficient user isolation queries
}
```

#### 1.2 Create Zod Schemas
**File**: `packages/backend/src/models/auth.model.ts`
```typescript
- RegisterInput schema (email, password)
- LoginInput schema (email, password)
- AuthResponse type (accessToken, user data)
- User type (from Prisma)
```

#### 1.3 Delete & Recreate Migrations
```bash
1. Delete prisma/migrations/ folder
2. rm prisma/dev.db (if exists)
3. npx prisma migrate dev --name init
4. npx prisma generate
```

**Validation**: 
- ✅ Prisma studio shows User, RefreshToken, Issue tables
- ✅ Foreign keys set up correctly
- ✅ Indexes created

---

### **Phase 2: Backend - Auth Infrastructure** (Est. 2 hours)

#### 2.1 Install Dependencies
```bash
cd packages/backend
pnpm add bcrypt jsonwebtoken cookie-parser express-rate-limit
pnpm add -D @types/bcrypt @types/jsonwebtoken @types/cookie-parser
```

#### 2.2 Create Auth Utilities
**File**: `packages/backend/src/utils/jwt.ts`
- `generateAccessToken(userId)` → 15min JWT
- `generateRefreshToken()` → Random token UUID
- `verifyAccessToken(token)` → Decode & validate
- JWT_SECRET from env variable

**File**: `packages/backend/src/utils/password.ts`
- `hashPassword(plaintext)` → bcrypt hash
- `comparePassword(plaintext, hash)` → boolean

#### 2.3 Create Auth Repository
**File**: `packages/backend/src/repositories/auth.repository.ts`
```typescript
- createUser(email, passwordHash)
- findUserByEmail(email)
- findUserById(id)
- createRefreshToken(userId, token, expiresAt)
- findRefreshToken(token)
- deleteRefreshToken(token)
- deleteAllUserRefreshTokens(userId)
```

#### 2.4 Create Auth Service
**File**: `packages/backend/src/services/auth.service.ts`
```typescript
- register(email, password) → { accessToken, refreshToken, user }
  - Validate email format
  - Check if user exists (409 Conflict)
  - Hash password
  - Create user
  - Generate tokens
  - Store refresh token in DB

- login(email, password) → { accessToken, refreshToken, user }
  - Find user by email
  - Compare password
  - Generate tokens
  - Store refresh token in DB

- refresh(refreshToken) → { accessToken, refreshToken }
  - Validate refresh token exists in DB
  - Check expiration
  - Generate new tokens
  - Delete old refresh token
  - Store new refresh token

- logout(refreshToken) → void
  - Delete refresh token from DB
```

#### 2.5 Create Auth Controller
**File**: `packages/backend/src/controllers/auth.controller.ts`
```typescript
- POST /register → 201 + set httpOnly cookie
- POST /login → 200 + set httpOnly cookie
- POST /refresh → 200 + set new httpOnly cookie
- POST /logout → 200 + clear cookie
```

#### 2.6 Create Auth Middleware
**File**: `packages/backend/src/middleware/auth.middleware.ts`
```typescript
- authenticateToken(req, res, next)
  - Extract token from Authorization header
  - Verify JWT
  - Attach req.userId
  - Pass to next() or return 401
```

**File**: `packages/backend/src/middleware/rate-limit.ts`
```typescript
- authRateLimiter: 10 requests per 15 minutes
```

#### 2.7 Update Routes
**File**: `packages/backend/src/routes/index.ts`
```typescript
- Add /auth routes (register, login, refresh, logout)
- Add rate limiting to auth routes
- Add authenticateToken middleware to /issues routes
```

#### 2.8 Update Server
**File**: `packages/backend/src/server.ts`
```typescript
- Add cookie-parser middleware
- Add JWT_SECRET to env validation
```

**Validation**:
- ✅ Register endpoint works (curl test)
- ✅ Login returns access token
- ✅ Refresh token stored as httpOnly cookie
- ✅ Protected routes return 401 without token
- ✅ Rate limiting triggers on auth endpoints

---

### **Phase 3: Backend - Update Issue Endpoints** (Est. 1 hour)

#### 3.1 Update Issue Repository
**File**: `packages/backend/src/repositories/issue.repository.ts`
```typescript
- Add userId parameter to all methods
- findAll(userId) → Filter by userId
- findById(id, userId) → Filter by userId
- create(data, userId) → Include userId
- update(id, data, userId) → Filter by userId
- delete(id, userId) → Filter by userId
```

#### 3.2 Update Issue Service
**File**: `packages/backend/src/services/issue.service.ts`
```typescript
- Add userId parameter to all methods
- Pass userId to repository methods
- Verify ownership in update/delete operations
```

#### 3.3 Update Issue Controller
**File**: `packages/backend/src/controllers/issue.controller.ts`
```typescript
- Extract userId from req.userId (set by auth middleware)
- Pass userId to service methods
- Remove hardcoded user logic
```

**Validation**:
- ✅ Creating issue with valid token works
- ✅ User A cannot see User B's issues
- ✅ User A cannot update/delete User B's issues
- ✅ All CRUD operations filter by userId

---

### **Phase 4: Frontend - Auth Context & API Client** (Est. 1.5 hours)

#### 4.1 Install Dependencies
```bash
cd packages/frontend
# No new dependencies needed (use existing React Query)
```

#### 4.2 Create Auth Types
**File**: `packages/frontend/src/types/auth.ts`
```typescript
- User type
- LoginCredentials type
- RegisterCredentials type
- AuthResponse type
```

#### 4.3 Update API Client
**File**: `packages/frontend/src/api/client.ts`
```typescript
- Add accessToken state (in memory)
- Add token to Authorization header
- Implement auto-refresh logic on 401
- Auth endpoints:
  - POST /auth/register
  - POST /auth/login
  - POST /auth/refresh
  - POST /auth/logout
```

#### 4.4 Create Auth Context
**File**: `packages/frontend/src/contexts/AuthContext.tsx`
```typescript
- AuthProvider component
- useAuth hook
- State: { user, accessToken, isAuthenticated, isLoading }
- Methods: login(), register(), logout(), refreshToken()
- Auto-refresh token on mount (check if refresh token exists)
- Auto-refresh timer (before 15min expiry)
```

#### 4.5 Create Auth Hooks
**File**: `packages/frontend/src/hooks/useAuth.ts`
```typescript
- useLogin() → React Query mutation
- useRegister() → React Query mutation
- useLogout() → React Query mutation
```

**Validation**:
- ✅ Login stores token in memory
- ✅ Token attached to API requests
- ✅ Auto-refresh works before expiry
- ✅ Logout clears token

---

### **Phase 5: Frontend - Auth UI Components** (Est. 1.5 hours)

#### 5.1 Create Auth Components
**File**: `packages/frontend/src/components/LoginForm.tsx`
- Email + password inputs
- Submit → useLogin()
- Loading state
- Error display
- "Register" link

**File**: `packages/frontend/src/components/RegisterForm.tsx`
- Email + password inputs
- Submit → useRegister()
- Auto-login on success
- Loading state
- Error display
- "Login" link

**File**: `packages/frontend/src/pages/AuthPage.tsx`
- Toggle between Login/Register
- Centered layout
- Simple, clean design (Tailwind)

#### 5.2 Create Protected Route Wrapper
**File**: `packages/frontend/src/components/ProtectedRoute.tsx`
```typescript
- Check isAuthenticated
- Redirect to /auth if not authenticated
- Show loading spinner while checking
```

#### 5.3 Update App.tsx
**File**: `packages/frontend/src/App.tsx`
```typescript
- Wrap with <AuthProvider>
- Add routing:
  - /auth → AuthPage
  - / → ProtectedRoute(Dashboard)
- Add auto-redirect on 401 (show toast)
```

#### 5.4 Update Existing Components
**File**: `packages/frontend/src/hooks/useIssues.ts`
- Update to use authenticated API client
- Handle 401 errors gracefully

**File**: `packages/frontend/src/components/Header.tsx`
- Add "Logout" button
- Show user email

**Validation**:
- ✅ Unauthenticated users redirected to /auth
- ✅ Register flow works end-to-end
- ✅ Login flow works end-to-end
- ✅ Logout clears state and redirects
- ✅ Session expiry shows toast and redirects

---

### **Phase 6: Testing & Polish** (Est. 1 hour)

#### 6.1 Create Test Script
**File**: `test-auth.sh` (or `.ps1` for Windows)
```bash
#!/bin/bash

# Test 1: Register new user
# Test 2: Login with credentials
# Test 3: Access protected endpoint with token
# Test 4: Access protected endpoint without token (expect 401)
# Test 5: Refresh token
# Test 6: Logout
# Test 7: Rate limiting on auth endpoints
```

#### 6.2 Manual Testing Checklist
- [ ] Register new user (User A)
- [ ] Login as User A
- [ ] Create 3 issues as User A
- [ ] Logout
- [ ] Register new user (User B)
- [ ] Verify User B sees 0 issues
- [ ] Create 2 issues as User B
- [ ] Verify User A still has 3 issues (login as A)
- [ ] Verify token auto-refreshes (wait 14+ minutes)
- [ ] Verify session expiry after 7 days (or mock expiry)
- [ ] Verify rate limiting (spam register endpoint)
- [ ] Verify password required (empty password)
- [ ] Verify email format validation

#### 6.3 Update Documentation
**File**: `README.md`
- Add authentication section
- Document API endpoints (register, login, refresh, logout)
- Document environment variables (JWT_SECRET)
- Update screenshots (with login page)
- Add security notes

**File**: `packages/backend/.env.example`
```
DATABASE_URL="file:./prisma/dev.db"
JWT_SECRET="your-super-secret-key-change-in-production"
NODE_ENV="development"
PORT=3001
```

---

## 🔧 Environment Variables

### Backend
```bash
JWT_SECRET=<generate strong secret>
DATABASE_URL=file:./prisma/dev.db
NODE_ENV=development
PORT=3001
```

**Generate JWT_SECRET**:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

---

## 📦 New Files to Create

### Backend (9 files)
1. `src/models/auth.model.ts` - Zod schemas
2. `src/repositories/auth.repository.ts` - DB operations
3. `src/services/auth.service.ts` - Business logic
4. `src/controllers/auth.controller.ts` - HTTP handlers
5. `src/middleware/auth.middleware.ts` - JWT verification
6. `src/middleware/rate-limit.ts` - Rate limiting
7. `src/utils/jwt.ts` - Token generation/verification
8. `src/utils/password.ts` - bcrypt helpers
9. `src/routes/auth.routes.ts` - Auth routes

### Frontend (7 files)
1. `src/types/auth.ts` - TypeScript types
2. `src/contexts/AuthContext.tsx` - Auth state
3. `src/hooks/useAuth.ts` - Auth mutations
4. `src/components/LoginForm.tsx` - Login UI
5. `src/components/RegisterForm.tsx` - Register UI
6. `src/pages/AuthPage.tsx` - Auth page wrapper
7. `src/components/ProtectedRoute.tsx` - Route guard

### Documentation (2 files)
1. `test-auth.sh` - Automated tests
2. `.env.example` - Environment template

---

## 🔄 Files to Modify

### Backend (6 files)
1. `prisma/schema.prisma` - Add User, RefreshToken models
2. `src/server.ts` - Add cookie-parser, env validation
3. `src/routes/index.ts` - Add auth routes, protect issue routes
4. `src/repositories/issue.repository.ts` - Add userId filtering
5. `src/services/issue.service.ts` - Add userId parameter
6. `src/controllers/issue.controller.ts` - Extract userId from req
7. `package.json` - Add dependencies

### Frontend (5 files)
1. `src/App.tsx` - Add AuthProvider, routing
2. `src/api/client.ts` - Add token handling, auto-refresh
3. `src/hooks/useIssues.ts` - Update for auth
4. `src/components/Header.tsx` - Add logout button
5. `package.json` - (No new deps needed)

---

## ⚠️ Critical Implementation Notes

### Security
- **NEVER** log passwords or tokens
- **ALWAYS** use bcrypt for passwords (not plain hashing)
- **ALWAYS** set httpOnly flag on refresh token cookie
- **ALWAYS** validate userId on all issue operations
- **NEVER** trust client-provided userId

### Error Handling
```typescript
// Auth-specific errors
class InvalidCredentialsError extends Error {
  constructor() {
    super('Invalid email or password');
    this.name = 'InvalidCredentialsError';
  }
}

class TokenExpiredError extends Error { ... }
class UserAlreadyExistsError extends Error { ... }
```

### Token Refresh Flow
```
1. Access token expires (15 min)
2. API returns 401
3. Frontend calls /auth/refresh with httpOnly cookie
4. Backend validates refresh token
5. Backend returns new access token + new refresh token
6. Frontend retries original request
7. If refresh fails → redirect to login
```

### Rate Limiting
```typescript
// Only apply to auth endpoints
const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 requests per window
  message: 'Too many requests, please try again later',
});
```

---

## 🎯 Success Criteria

### Functional
- ✅ Users can register with email + password
- ✅ Users can login with credentials
- ✅ Users can logout (invalidates refresh token)
- ✅ Access token auto-refreshes before expiry
- ✅ Users only see their own issues
- ✅ Protected routes redirect to login
- ✅ Rate limiting prevents brute force

### Technical
- ✅ All types are strictly typed (no `any`)
- ✅ Layered architecture maintained (Controller → Service → Repository)
- ✅ Passwords hashed with bcrypt
- ✅ JWT tokens properly signed and verified
- ✅ Refresh tokens stored in database
- ✅ httpOnly cookies prevent XSS
- ✅ All queries filter by userId

### User Experience
- ✅ Registration auto-logs user in
- ✅ Session expiry shows friendly message
- ✅ Loading states on all auth actions
- ✅ Clear error messages (validation, auth failures)
- ✅ Smooth token refresh (no interruption)

---

## 🚀 Execution Order

**Follow this exact sequence:**

1. **Phase 1**: Database schema (foundation)
2. **Phase 2**: Backend auth infrastructure (core security)
3. **Phase 3**: Update issue endpoints (multi-user isolation)
4. **Phase 4**: Frontend auth context (state management)
5. **Phase 5**: Frontend UI (user-facing)
6. **Phase 6**: Testing & documentation (validation)

**DO NOT skip phases or jump ahead. Each phase depends on the previous.**

---

## 📝 Post-Implementation Tasks

### Immediate
- [ ] Update README with auth documentation
- [ ] Add .env.example with JWT_SECRET
- [ ] Test all endpoints with curl
- [ ] Verify user isolation (create 2 users, test)
- [ ] Check rate limiting works

### Future Enhancements (Out of Scope)
- Email verification
- Password reset flow
- OAuth (Google, GitHub)
- Role-based access control (admin, viewer)
- Team/organization support
- Audit log (who accessed what)

---

## 💡 Top 0.1% Implementation Tips

### Build Bottom-Up
1. **Types first** → Zod schemas → TypeScript types
2. **Repository** → Data access, no business logic
3. **Service** → Business logic, validation
4. **Controller** → HTTP only (req/res)
5. **Test manually** at each layer

### Type Safety
```typescript
// ✅ Derive types from Zod
const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});
type RegisterInput = z.infer<typeof registerSchema>;

// ❌ Never duplicate types
type RegisterInput = { email: string; password: string };
```

### Error Messages
```typescript
// ✅ User-friendly
"Invalid email or password"

// ❌ Too specific (security risk)
"Password incorrect"
"User not found"
```

### Optimistic Updates
```typescript
// Even with auth, maintain optimistic UI
const updateIssue = useUpdateIssue();
updateIssue.mutate(
  { id, data },
  {
    onMutate: async (newData) => {
      // Instant UI update
    },
    onError: (err, variables, context) => {
      // Rollback on failure
    },
  }
);
```

---

**Ready to execute when you give the green light.** 🚦

**Estimated Total Time**: 6-8 hours (if no blockers)

**Risk Level**: 🟡 Medium
- Database migration (destructive)
- Complex token refresh logic
- Multi-layer changes across stack

**Recommended**: Commit after each phase for easy rollback.
