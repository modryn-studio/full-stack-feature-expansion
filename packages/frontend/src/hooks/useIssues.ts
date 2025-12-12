import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import type { CreateIssueInput, UpdateIssueInput, Issue } from '../types/issue';

// Query keys
const ISSUES_KEY = ['issues'] as const;

/**
 * Hook to fetch all issues
 */
export function useIssues() {
  return useQuery({
    queryKey: ISSUES_KEY,
    queryFn: () => apiClient.getIssues(),
  });
}

/**
 * Hook to create a new issue
 */
export function useCreateIssue() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateIssueInput) => apiClient.createIssue(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ISSUES_KEY });
    },
  });
}

/**
 * Hook to update an issue
 */
export function useUpdateIssue() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateIssueInput }) =>
      apiClient.updateIssue(id, data),
    // Optimistic update for better UX
    onMutate: async ({ id, data }) => {
      await queryClient.cancelQueries({ queryKey: ISSUES_KEY });
      const previousIssues = queryClient.getQueryData<Issue[]>(ISSUES_KEY);

      queryClient.setQueryData<Issue[]>(ISSUES_KEY, (old) =>
        old?.map((issue) =>
          issue.id === id ? { ...issue, ...data } : issue
        )
      );

      return { previousIssues };
    },
    onError: (_err, _variables, context) => {
      if (context?.previousIssues) {
        queryClient.setQueryData(ISSUES_KEY, context.previousIssues);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ISSUES_KEY });
    },
  });
}

/**
 * Hook to delete an issue
 */
export function useDeleteIssue() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => apiClient.deleteIssue(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ISSUES_KEY });
    },
  });
}
