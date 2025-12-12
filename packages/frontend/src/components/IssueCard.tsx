import type { Issue, IssueStatus } from '../types/issue';
import { STATUS_CONFIG } from '../types/issue';
import { useUpdateIssue, useDeleteIssue } from '../hooks/useIssues';

interface IssueCardProps {
  issue: Issue;
}

export function IssueCard({ issue }: IssueCardProps) {
  const updateIssue = useUpdateIssue();
  const deleteIssue = useDeleteIssue();

  const statusOptions: IssueStatus[] = ['open', 'in_progress', 'done'];
  const currentConfig = STATUS_CONFIG[issue.status];

  const handleStatusChange = (newStatus: IssueStatus) => {
    if (newStatus !== issue.status) {
      updateIssue.mutate({ id: issue.id, data: { status: newStatus } });
    }
  };

  const handleDelete = () => {
    if (window.confirm('Are you sure you want to delete this issue?')) {
      deleteIssue.mutate(issue.id);
    }
  };

  const formattedDate = new Date(issue.createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-shadow p-4">
      {/* Header with title and delete */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <h3 className="font-medium text-gray-900 line-clamp-2">{issue.title}</h3>
        <button
          onClick={handleDelete}
          disabled={deleteIssue.isPending}
          className="flex-shrink-0 p-1 text-gray-400 hover:text-red-500 transition-colors"
          title="Delete issue"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
            />
          </svg>
        </button>
      </div>

      {/* Description */}
      {issue.description && (
        <p className="text-sm text-gray-600 mb-3 line-clamp-3">{issue.description}</p>
      )}

      {/* Footer with date and status selector */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-100">
        <span className="text-xs text-gray-500">{formattedDate}</span>

        {/* Status Dropdown */}
        <select
          value={issue.status}
          onChange={(e) => handleStatusChange(e.target.value as IssueStatus)}
          disabled={updateIssue.isPending}
          className={`text-xs font-medium px-2 py-1 rounded-full border-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500 ${currentConfig.bgColor} ${currentConfig.color}`}
        >
          {statusOptions.map((status) => (
            <option key={status} value={status}>
              {STATUS_CONFIG[status].label}
            </option>
          ))}
        </select>
      </div>

      {/* Loading indicator */}
      {(updateIssue.isPending || deleteIssue.isPending) && (
        <div className="absolute inset-0 bg-white/50 rounded-lg flex items-center justify-center">
          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-indigo-600"></div>
        </div>
      )}
    </div>
  );
}
