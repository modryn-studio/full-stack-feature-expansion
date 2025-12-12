import { issueRepository } from '../repositories/issue.repository.js';
import type { CreateIssueInput, UpdateIssueInput, IssueFilter, Issue } from '../models/issue.model.js';

export class IssueNotFoundError extends Error {
  constructor(id: string) {
    super(`Issue with id '${id}' not found`);
    this.name = 'IssueNotFoundError';
  }
}

export const issueService = {
  /**
   * Create a new issue for a user
   */
  async createIssue(data: CreateIssueInput, userId: string): Promise<Issue> {
    return issueRepository.create(data, userId);
  },

  /**
   * Get all issues for a user with optional filtering
   */
  async getIssues(userId: string, filter?: IssueFilter): Promise<Issue[]> {
    return issueRepository.findAll(userId, filter);
  },

  /**
   * Get a single issue by ID for a user
   */
  async getIssueById(id: string, userId: string): Promise<Issue> {
    const issue = await issueRepository.findById(id, userId);
    if (!issue) {
      throw new IssueNotFoundError(id);
    }
    return issue;
  },

  /**
   * Update an issue for a user
   */
  async updateIssue(id: string, userId: string, data: UpdateIssueInput): Promise<Issue> {
    const issue = await issueRepository.update(id, userId, data);
    if (!issue) {
      throw new IssueNotFoundError(id);
    }
    return issue;
  },

  /**
   * Delete an issue for a user
   */
  async deleteIssue(id: string, userId: string): Promise<Issue> {
    const issue = await issueRepository.delete(id, userId);
    if (!issue) {
      throw new IssueNotFoundError(id);
    }
    return issue;
  },
};
