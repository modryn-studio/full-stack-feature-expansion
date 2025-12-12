import express, { type Express } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import routes from './routes/index.js';
import { errorHandler, requestLogger } from './middleware/error-handler.js';
import { validateJwtConfig } from './utils/jwt.js';

const app: Express = express();
const PORT = process.env.PORT || 3001;

// Validate JWT config on startup
validateJwtConfig();

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true, // Allow cookies
}));
app.use(express.json());
app.use(cookieParser());
app.use(requestLogger);

// API routes
app.use('/api', routes);

// Error handling (must be last)
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  console.log(`
🚀 Bug Tracker API running at http://localhost:${PORT}

Auth Endpoints:
  POST   /api/auth/register - Register a new user
  POST   /api/auth/login    - Login with email/password
  POST   /api/auth/refresh  - Refresh access token
  POST   /api/auth/logout   - Logout (invalidate refresh token)
  GET    /api/auth/me       - Get current user (protected)

Issue Endpoints (protected):
  POST   /api/issues      - Create an issue
  GET    /api/issues      - List all issues (filter: ?status=open|in_progress|done)
  GET    /api/issues/:id  - Get an issue by ID
  PATCH  /api/issues/:id  - Update an issue
  DELETE /api/issues/:id  - Delete an issue

Other:
  GET    /api/health      - Health check
  `);
});

export default app;
