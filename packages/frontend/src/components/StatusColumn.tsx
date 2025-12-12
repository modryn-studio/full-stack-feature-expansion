import type { Issue, IssueStatus } from '../types/issue';
import { STATUS_CONFIG } from '../types/issue';
import { IssueCard } from './IssueCard';

interface StatusColumnProps {
  status: IssueStatus;
  issues: Issue[];
}

export function StatusColumn({ status, issues }: StatusColumnProps) {
  const config = STATUS_CONFIG[status];
  const filteredIssues = issues.filter((issue) => issue.status === status);

  return (
    <div className="flex flex-col bg-gray-100 rounded-xl min-h-[200px] md:min-h-[500px]">
      {/* Column Header */}
      <div className="flex items-center gap-2 p-4 border-b border-gray-200">
        <span
          className={`px-2.5 py-0.5 rounded-full text-sm font-medium ${config.bgColor} ${config.color}`}
        >
          {config.label}
        </span>
        <span className="text-sm text-gray-500 font-medium">
          {filteredIssues.length}
        </span>
      </div>

      {/* Issues List */}
      <div className="flex-1 p-3 space-y-3 overflow-y-auto">
        {filteredIssues.length === 0 ? (
          <div className="flex items-center justify-center h-32 text-gray-400 text-sm">
            No issues
          </div>
        ) : (
          filteredIssues.map((issue) => (
            <IssueCard key={issue.id} issue={issue} />
          ))
        )}
      </div>
    </div>
  );
}
