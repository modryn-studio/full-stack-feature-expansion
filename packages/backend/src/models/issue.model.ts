import { z } from 'zod';

// Valid status values
export const IssueStatus = {
  OPEN: 'open',
  IN_PROGRESS: 'in_progress',
  DONE: 'done',
} as const;

export type IssueStatus = (typeof IssueStatus)[keyof typeof IssueStatus];

// Zod schemas for validation
export const createIssueSchema = z.object({
  title: z
    .string()
    .min(1, 'Title is required')
    .max(200, 'Title must be less than 200 characters'),
  description: z
    .string()
    .max(2000, 'Description must be less than 2000 characters')
    .default(''),
  status: z.enum(['open', 'in_progress', 'done']).optional().default('open'),
});

export const updateIssueSchema = z.object({
  title: z
    .string()
    .min(1, 'Title is required')
    .max(200, 'Title must be less than 200 characters')
    .optional(),
  description: z
    .string()
    .max(2000, 'Description must be less than 2000 characters')
    .optional(),
  status: z.enum(['open', 'in_progress', 'done']).optional(),
});

export const issueFilterSchema = z.object({
  status: z.enum(['open', 'in_progress', 'done']).optional(),
});

// TypeScript types derived from schemas
export type CreateIssueInput = z.infer<typeof createIssueSchema>;
export type UpdateIssueInput = z.infer<typeof updateIssueSchema>;
export type IssueFilter = z.infer<typeof issueFilterSchema>;

// Issue entity type (matches Prisma model)
export interface Issue {
  id: string;
  title: string;
  description: string;
  status: IssueStatus;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
}
