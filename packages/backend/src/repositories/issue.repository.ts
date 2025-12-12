import { PrismaClient } from '@prisma/client';
import type { CreateIssueInput, UpdateIssueInput, IssueFilter, Issue } from '../models/issue.model.js';

const prisma = new PrismaClient();

export const issueRepository = {
  /**
   * Create a new issue for a specific user
   */
  async create(data: CreateIssueInput, userId: string): Promise<Issue> {
    return prisma.issue.create({
      data: {
        title: data.title,
        description: data.description ?? '',
        status: data.status ?? 'open',
        userId,
      },
    }) as Promise<Issue>;
  },

  /**
   * Find all issues for a specific user with optional status filter
   */
  async findAll(userId: string, filter?: IssueFilter): Promise<Issue[]> {
    return prisma.issue.findMany({
      where: {
        userId,
        ...(filter?.status ? { status: filter.status } : {}),
      },
      orderBy: { createdAt: 'desc' },
    }) as Promise<Issue[]>;
  },

  /**
   * Find a single issue by ID for a specific user
   */
  async findById(id: string, userId: string): Promise<Issue | null> {
    return prisma.issue.findFirst({
      where: { id, userId },
    }) as Promise<Issue | null>;
  },

  /**
   * Update an issue by ID for a specific user
   */
  async update(id: string, userId: string, data: UpdateIssueInput): Promise<Issue | null> {
    // First check ownership
    const existing = await prisma.issue.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      return null;
    }

    return prisma.issue.update({
      where: { id },
      data,
    }) as Promise<Issue>;
  },

  /**
   * Delete an issue by ID for a specific user
   */
  async delete(id: string, userId: string): Promise<Issue | null> {
    // First check ownership
    const existing = await prisma.issue.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      return null;
    }

    return prisma.issue.delete({
      where: { id },
    }) as Promise<Issue>;
  },

  /**
   * Check if an issue exists for a specific user
   */
  async exists(id: string, userId: string): Promise<boolean> {
    const count = await prisma.issue.count({
      where: { id, userId },
    });
    return count > 0;
  },
};

// Graceful shutdown
process.on('beforeExit', async () => {
  await prisma.$disconnect();
});
