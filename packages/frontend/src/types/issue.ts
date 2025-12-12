// Issue status types
export type IssueStatus = 'open' | 'in_progress' | 'done';

// Issue entity
export interface Issue {
  id: string;
  title: string;
  description: string;
  status: IssueStatus;
  createdAt: string;
  updatedAt: string;
}

// API input types
export interface CreateIssueInput {
  title: string;
  description?: string;
  status?: IssueStatus;
}

export interface UpdateIssueInput {
  title?: string;
  description?: string;
  status?: IssueStatus;
}

// API error response
export interface ApiError {
  error: {
    message: string;
    type: string;
  };
}

// Status display configuration
export const STATUS_CONFIG: Record<
  IssueStatus,
  { label: string; color: string; bgColor: string }
> = {
  open: {
    label: 'Open',
    color: 'text-blue-700',
    bgColor: 'bg-blue-100',
  },
  in_progress: {
    label: 'In Progress',
    color: 'text-yellow-700',
    bgColor: 'bg-yellow-100',
  },
  done: {
    label: 'Done',
    color: 'text-green-700',
    bgColor: 'bg-green-100',
  },
};
