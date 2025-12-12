import type { Request, Response, NextFunction } from 'express';
import { issueService } from '../services/issue.service.js';
import { createIssueSchema, updateIssueSchema, issueFilterSchema } from '../models/issue.model.js';
import { ValidationError } from '../middleware/error-handler.js';
import type { AuthenticatedRequest } from '../middleware/auth.middleware.js';

export const issueController = {
  /**
   * POST /api/issues - Create a new issue
   */
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const { userId } = req as AuthenticatedRequest;
      
      const parseResult = createIssueSchema.safeParse(req.body);
      if (!parseResult.success) {
        throw new ValidationError(parseResult.error.errors[0].message);
      }

      const issue = await issueService.createIssue(parseResult.data, userId);
      res.status(201).json(issue);
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/issues - List all issues (with optional status filter)
   */
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { userId } = req as AuthenticatedRequest;
      
      const parseResult = issueFilterSchema.safeParse(req.query);
      if (!parseResult.success) {
        throw new ValidationError(parseResult.error.errors[0].message);
      }

      const issues = await issueService.getIssues(userId, parseResult.data);
      res.json(issues);
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/issues/:id - Get a single issue
   */
  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const { userId } = req as AuthenticatedRequest;
      const { id } = req.params;
      const issue = await issueService.getIssueById(id, userId);
      res.json(issue);
    } catch (error) {
      next(error);
    }
  },

  /**
   * PATCH /api/issues/:id - Update an issue
   */
  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const { userId } = req as AuthenticatedRequest;
      const { id } = req.params;
      
      const parseResult = updateIssueSchema.safeParse(req.body);
      if (!parseResult.success) {
        throw new ValidationError(parseResult.error.errors[0].message);
      }

      const issue = await issueService.updateIssue(id, userId, parseResult.data);
      res.json(issue);
    } catch (error) {
      next(error);
    }
  },

  /**
   * DELETE /api/issues/:id - Delete an issue
   */
  async delete(req: Request, res: Response, next: NextFunction) {
    try {
      const { userId } = req as AuthenticatedRequest;
      const { id } = req.params;
      await issueService.deleteIssue(id, userId);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },
};
