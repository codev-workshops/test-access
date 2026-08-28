import { createContext, useContext, useReducer, type ReactNode, type Dispatch } from 'react';
import { reportViewReducer, initialReportViewState } from './reportViewReducer';
import type { ReportViewState, ReportViewAction } from './types';

interface ReportViewContextValue {
  state: ReportViewState;
  dispatch: Dispatch<ReportViewAction>;
}

const ReportViewContext = createContext<ReportViewContextValue | null>(null);

export function ReportViewProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reportViewReducer, initialReportViewState);
  return (
    <ReportViewContext.Provider value={{ state, dispatch }}>
      {children}
    </ReportViewContext.Provider>
  );
}

export function useReportView(): ReportViewContextValue {
  const ctx = useContext(ReportViewContext);
  if (!ctx) {
    throw new Error('useReportView must be used within a ReportViewProvider.');
  }
  return ctx;
}
