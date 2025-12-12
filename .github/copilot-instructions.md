# GitHub Copilot Custom Instructions

## Project Context

This is a **production-quality full-stack bug tracker** built as a portfolio piece. Every decision prioritizes clean architecture, type safety, and professional presentation over feature quantity.

**Tech Stack:**
- Backend: TypeScript + Express + Prisma + SQLite + Zod
- Frontend: React 18 + TypeScript + Vite + Tailwind + React Query
- Monorepo: pnpm workspaces

**Architecture Pattern:**
```
Frontend: Components → Hooks → API Client
Backend: Controllers → Services → Repositories → Database
```

---

## Core Principles (Top 0.1% Mindset)

### 1. Type Safety is Non-Negotiable
- **Never use `any`** - use `unknown` if truly needed, then narrow
- **Zod schemas = TypeScript types** - derive types from schemas, not the reverse
- **Prisma generates truth** - repository types come from Prisma, not manual typing
- **Generic types over duplication** - prefer `<T extends Issue>` to repeated interfaces

**Example:**
```typescript
// ❌ Bad
function updateIssue(data: any) { ... }

// ✅ Good
function updateIssue(data: UpdateIssueInput): Promise<Issue> { ... }
```

### 2. Layered Architecture is Sacred
**Never skip layers or mix concerns:**
- Controllers handle HTTP only (req/res, status codes)
- Services contain business logic (validation, workflows)
- Repositories handle data access (SQL, ORM)
- Models define types and validation schemas

**Example:**
```typescript
// ❌ Bad - Controller doing business logic
async create(req, res) {
  const issue = await prisma.issue.create({ data: req.body });
  res.json(issue);
}

// ✅ Good - Proper layering
async create(req, res, next) {
  try {
    const validated = createIssueSchema.parse(req.body);
    const issue = await issueService.createIssue(validated);
    res.status(201).json(issue);
  } catch (error) {
    next(error);
  }
}
```

### 3. Optimistic UI > Loading Spinners
- Use React Query's `onMutate` for instant feedback
- Show spinners only for initial loads
- Never block UI for mutations
- Always provide rollback on error

**Example:**
```typescript
// ✅ Optimistic update pattern
useMutation({
  mutationFn: updateIssue,
  onMutate: async (newData) => {
    await queryClient.cancelQueries(['issues']);
    const previous = queryClient.getQueryData(['issues']);
    queryClient.setQueryData(['issues'], (old) => 
      old.map(issue => issue.id === newData.id ? { ...issue, ...newData } : issue)
    );
    return { previous };
  },
  onError: (err, variables, context) => {
    queryClient.setQueryData(['issues'], context.previous);
  }
});
```

### 4. Error Handling is User Experience
- **User-facing errors are friendly:** "That issue doesn't exist" not "404"
- **Developer errors are detailed:** Include stack traces in dev mode
- **Validation errors are specific:** "Title must be at least 3 characters"
- **Always provide recovery:** Retry button, clear cache, reload

### 5. Code Should Tell a Story
```typescript
// ❌ Bad - What does this do?
const x = data.filter(d => d.s === 'o').length;

// ✅ Good - Self-documenting
const openIssueCount = issues.filter(issue => issue.status === 'open').length;
```

**Comments explain WHY, not WHAT:**
```typescript
// ❌ Bad comment
// Loop through issues
for (const issue of issues) { ... }

// ✅ Good comment
// Prisma doesn't support conditional updates in transactions,
// so we update status separately if it changed
if (updatedStatus !== originalStatus) { ... }
```

---

## Code Style Guidelines

### TypeScript

**Prefer `type` over `interface` for data structures:**
```typescript
// ✅ Preferred
type Issue = {
  id: string;
  title: string;
  status: IssueStatus;
};

// ⚠️ Use only for extendable APIs
interface IIssueRepository {
  create(data: CreateIssueInput): Promise<Issue>;
}
```

**Use strict null checks:**
```typescript
// ❌ Bad
const issue = await repository.findById(id);
return issue.title; // Might be null!

// ✅ Good
const issue = await repository.findById(id);
if (!issue) {
  throw new IssueNotFoundError(id);
}
return issue.title;
```

**Prefer const assertions:**
```typescript
// ✅ Preferred
export const IssueStatus = {
  OPEN: 'open',
  IN_PROGRESS: 'in_progress',
  DONE: 'done',
} as const;

export type IssueStatus = (typeof IssueStatus)[keyof typeof IssueStatus];
```

### React

**Prefer function components with hooks:**
```typescript
// ✅ Always use this pattern
export function IssueCard({ issue }: IssueCardProps) {
  const updateIssue = useUpdateIssue();
  // ...
}
```

**Extract complex logic to custom hooks:**
```typescript
// ✅ Good separation
function useIssueStatusChange(issue: Issue) {
  const updateIssue = useUpdateIssue();
  
  const changeStatus = useCallback((newStatus: IssueStatus) => {
    updateIssue.mutate({ id: issue.id, data: { status: newStatus } });
  }, [issue.id, updateIssue]);
  
  return { changeStatus, isUpdating: updateIssue.isPending };
}
```

**Avoid prop drilling - use composition:**
```typescript
// ❌ Bad
<Board onIssueClick={handleClick} onStatusChange={handleStatus} ... />

// ✅ Good
<Board>
  {issues.map(issue => (
    <IssueCard key={issue.id} issue={issue} />
  ))}
</Board>
```

### Styling (Tailwind)

**Use semantic utility groups:**
```tsx
// ✅ Good - Grouped by concern
<div className="
  flex items-center gap-2           // Layout
  px-4 py-2                         // Spacing
  bg-white border border-gray-200   // Appearance
  rounded-lg shadow-sm              // Effects
  hover:shadow-md transition-shadow // Interactions
">
```

**Extract repeated patterns to components:**
```tsx
// ❌ Bad - Repeated classes
<button className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">Save</button>
<button className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">Delete</button>

// ✅ Good - Reusable component
function Button({ variant = 'primary', children, ...props }: ButtonProps) {
  const variants = {
    primary: 'bg-indigo-600 hover:bg-indigo-700',
    danger: 'bg-red-600 hover:bg-red-700',
  };
  return (
    <button className={`px-4 py-2 text-white rounded-lg ${variants[variant]}`} {...props}>
      {children}
    </button>
  );
}
```

---

## When Adding New Features

### 1. Start with Types
```typescript
// Step 1: Define the type
type Comment = {
  id: string;
  issueId: string;
  content: string;
  authorName: string;
  createdAt: Date;
};

// Step 2: Create Zod schema
const createCommentSchema = z.object({
  issueId: z.string(),
  content: z.string().min(1).max(1000),
  authorName: z.string().min(1).max(100),
});

// Step 3: Derive input type
type CreateCommentInput = z.infer<typeof createCommentSchema>;
```

### 2. Build Bottom-Up (Repository → Service → Controller)
```typescript
// Step 1: Repository (data access)
async createComment(data: CreateCommentInput): Promise<Comment> {
  return prisma.comment.create({ data });
}

// Step 2: Service (business logic)
async addComment(data: CreateCommentInput): Promise<Comment> {
  // Verify issue exists
  const issue = await issueRepository.findById(data.issueId);
  if (!issue) throw new IssueNotFoundError(data.issueId);
  
  return commentRepository.createComment(data);
}

// Step 3: Controller (HTTP)
async create(req, res, next) {
  try {
    const validated = createCommentSchema.parse(req.body);
    const comment = await commentService.addComment(validated);
    res.status(201).json(comment);
  } catch (error) {
    next(error);
  }
}
```

### 3. Test Manually Before Moving On
```bash
# Don't assume it works - verify
curl -X POST http://localhost:3001/api/comments \
  -H "Content-Type: application/json" \
  -d '{"issueId":"xyz","content":"test","authorName":"John"}'
```

---

## Common Patterns

### Error Handling Pattern
```typescript
// Custom error classes
export class NotFoundError extends Error {
  constructor(resource: string, id: string) {
    super(`${resource} with id '${id}' not found`);
    this.name = 'NotFoundError';
  }
}

// Service layer
async getIssue(id: string): Promise<Issue> {
  const issue = await repository.findById(id);
  if (!issue) {
    throw new NotFoundError('Issue', id);
  }
  return issue;
}

// Error handler middleware
if (err instanceof NotFoundError) {
  return res.status(404).json({
    error: { message: err.message, type: 'NOT_FOUND' }
  });
}
```

### Validation Pattern
```typescript
// Zod schemas with custom messages
const schema = z.object({
  title: z.string()
    .min(1, 'Title is required')
    .max(200, 'Title must be less than 200 characters'),
  status: z.enum(['open', 'in_progress', 'done'], {
    errorMap: () => ({ message: 'Status must be open, in_progress, or done' })
  })
});

// Use safeParse for better errors
const result = schema.safeParse(data);
if (!result.success) {
  throw new ValidationError(result.error.errors[0].message);
}
```

### React Query Pattern
```typescript
// Always separate hooks by concern
export function useIssues() {
  return useQuery({
    queryKey: ['issues'],
    queryFn: () => apiClient.getIssues(),
  });
}

export function useCreateIssue() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data: CreateIssueInput) => apiClient.createIssue(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issues'] });
    },
  });
}
```

---

## Performance Considerations

### Backend
```typescript
// ✅ Use select to limit fields
await prisma.issue.findMany({
  select: { id: true, title: true, status: true }
});

// ✅ Add indexes for filtered columns
@@index([status])
@@index([createdAt])

// ✅ Batch operations when possible
await prisma.issue.updateMany({
  where: { status: 'open' },
  data: { status: 'closed' }
});
```

### Frontend
```typescript
// ✅ Memoize expensive computations
const groupedIssues = useMemo(() => 
  issues.reduce((acc, issue) => {
    acc[issue.status] = [...(acc[issue.status] || []), issue];
    return acc;
  }, {} as Record<IssueStatus, Issue[]>),
  [issues]
);

// ✅ Use callback to prevent re-renders
const handleStatusChange = useCallback((id: string, status: IssueStatus) => {
  updateIssue.mutate({ id, data: { status } });
}, [updateIssue]);
```

---

## Security Checklist

**Input Validation:**
- ✅ Validate all user input with Zod
- ✅ Sanitize strings (trim whitespace)
- ✅ Limit string lengths (prevent DOS)
- ✅ Check file sizes before upload

**Database:**
- ✅ Use Prisma (prevents SQL injection)
- ✅ Never expose raw SQL errors to users
- ✅ Limit query results (pagination)

**API:**
- ✅ Configure CORS properly
- ✅ Rate limit endpoints (express-rate-limit)
- ✅ Validate content-type headers
- ✅ Use HTTPS in production

---

## Documentation Standards

### README Must Have:
1. **Hero section** - Title, description, screenshot
2. **Features** - What it does (bullets)
3. **Architecture diagram** - Visual overview
4. **Getting started** - One command to run
5. **API docs** - Request/response examples
6. **Known limitations** - With reasons
7. **Tech stack** - With rationale

### Code Comments:
```typescript
/**
 * Updates an issue's status with optimistic UI update.
 * 
 * If the update fails, the UI will automatically rollback
 * to the previous state. This provides instant feedback
 * while maintaining data consistency.
 * 
 * @param id - Issue identifier
 * @param status - New status to set
 * @throws IssueNotFoundError if issue doesn't exist
 */
async updateStatus(id: string, status: IssueStatus): Promise<Issue> {
  // Implementation
}
```

---

## Testing Strategy (When Implemented)

### What to Test

**Backend:**
```typescript
// Service layer - business logic
describe('IssueService', () => {
  it('throws NotFoundError when updating non-existent issue', async () => {
    await expect(service.updateIssue('invalid', {}))
      .rejects.toThrow(IssueNotFoundError);
  });
});

// API endpoints - integration
describe('POST /api/issues', () => {
  it('returns 400 when title is missing', async () => {
    const res = await request(app)
      .post('/api/issues')
      .send({ description: 'test' });
    
    expect(res.status).toBe(400);
    expect(res.body.error.type).toBe('VALIDATION_ERROR');
  });
});
```

**Frontend:**
```typescript
// Component rendering
test('IssueCard displays title and description', () => {
  render(<IssueCard issue={mockIssue} />);
  expect(screen.getByText('Test Issue')).toBeInTheDocument();
});

// Hook behavior
test('useCreateIssue invalidates cache on success', async () => {
  const { result } = renderHook(() => useCreateIssue());
  await act(() => result.current.mutate(mockData));
  
  expect(queryClient.invalidateQueries).toHaveBeenCalledWith(['issues']);
});
```

---

## Deployment Checklist

**Pre-deployment:**
- [ ] All TypeScript compiles (`tsc --noEmit`)
- [ ] Build succeeds (`pnpm build`)
- [ ] Environment variables documented
- [ ] Database migrations committed
- [ ] Error handling tested
- [ ] CORS configured for production domain

**Platform Setup:**
- [ ] Set `NODE_ENV=production`
- [ ] Configure database URL
- [ ] Set up health check endpoint
- [ ] Enable logging/monitoring
- [ ] Configure auto-scaling if needed

**Post-deployment:**
- [ ] Test all API endpoints
- [ ] Verify frontend loads
- [ ] Check error logging works
- [ ] Update README with live URL
- [ ] Monitor initial traffic

---

## Communication Guidelines

### Commit Messages
```bash
# ✅ Good - Describe the change's impact
"Add optimistic updates to issue status changes for instant UX"
"Fix race condition in create issue modal"
"Refactor: Extract status column into separate component"

# ❌ Bad - Vague
"fix bug"
"update code"
"changes"
```

### Pull Request Template
```markdown
## What
Brief description of the change

## Why
Business reason or problem solved

## How
Technical approach (if non-obvious)

## Testing
- [ ] Manual testing done
- [ ] TypeScript compiles
- [ ] No console errors

## Screenshots
(if UI change)
```

---

## Copilot-Specific Instructions

### When I Ask You to Generate Code:

**1. Ask Clarifying Questions First**
- "Should this validation be on frontend, backend, or both?"
- "Do you want optimistic updates for this mutation?"
- "Should this be a new component or extend existing?"

**2. Generate in Layers**
- Start with types/schemas
- Then repository, then service, then controller
- Test each layer before moving up

**3. Include Error Handling**
- Every async function has try-catch or error boundary
- User-facing errors are friendly
- Always log errors for debugging

**4. Follow Existing Patterns**
- Match current code style exactly
- Use same naming conventions
- Keep same file structure

**5. Provide Usage Examples**
```typescript
// After generating a function, show how to use it:

// Example usage:
const issue = await issueService.createIssue({
  title: 'New bug',
  description: 'Details here'
});
```

### When I Ask For Help Debugging:

1. **Check type errors first** - TypeScript catches most bugs
2. **Verify data flow** - Log at each layer boundary
3. **Test API directly** - Isolate frontend vs backend
4. **Check React Query cache** - Use devtools
5. **Look at network tab** - Verify requests/responses

### When Suggesting Improvements:

**Frame as trade-offs:**
```
Option 1: Add pagination
- Pros: Handles large datasets, better performance
- Cons: More complex code, needs backend changes
- Time: ~2 hours

Option 2: Add client-side filtering
- Pros: Simple, works with existing API
- Cons: Doesn't scale past ~100 items
- Time: ~30 minutes

Recommendation: Option 2 for MVP, Option 1 for production
```

---

## Emergency Debugging Playbook

### "Nothing works!"
1. Check TypeScript errors (`pnpm --filter backend tsc --noEmit`)
2. Check browser console for errors
3. Check network tab for failed requests
4. Check backend terminal for crashes
5. Restart both servers

### "API returns 500"
1. Check backend terminal for stack trace
2. Add console.log in controller → service → repository
3. Verify database has data (`npx prisma studio`)
4. Test with curl to isolate frontend

### "UI not updating"
1. Check React Query devtools
2. Verify mutation `onSuccess` calls `invalidateQueries`
3. Check if data is cached (try force refetch)
4. Look for console errors

### "Build fails"
1. Check TypeScript errors
2. Clear `node_modules` and reinstall (`pnpm install`)
3. Clear build cache (`rm -rf dist`)
4. Check for circular dependencies

---

## Final Thoughts from Top 0.1% Perspective

**What separates good from great:**

1. **Consistency** - Every file follows the same patterns
2. **Clarity** - Anyone can understand the code in 5 minutes
3. **Completeness** - Error states, loading states, empty states all handled
4. **Communication** - Code explains decisions, README tells the story
5. **Pragmatism** - Ship what matters, document what's missing

**Remember:**
- Perfect is the enemy of shipped
- Type safety catches bugs cheaper than tests
- Users care about UX, not your stack
- Documentation is a feature
- Clean code is easier to extend than clever code

**When in doubt:**
1. Add more types
2. Split into smaller functions
3. Write a comment explaining why
4. Test it manually
5. Ship it

---

**This project embodies: Quality over quantity. Shipping over perfecting. Communication over complexity.**
