import { useQuery } from '@tanstack/react-query';
import { fetchReport } from '@/services/apiClient';
import { useReportView } from '../state/ReportViewProvider';

// Fetches and caches the report snapshot, keyed by the selected reporting period.
export function useReportSnapshot() {
  const { state } = useReportView();
  const { period } = state;
  return useQuery({
    queryKey: ['report', period.preset, period.from, period.to],
    queryFn: () => fetchReport(period),
    staleTime: 60_000,
  });
}
