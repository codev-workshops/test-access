import { useCallback } from 'react';
import type { PeriodPreset } from '@shared/types/period';
import { useReportView } from '../state/ReportViewProvider';

// Manages the reporting period: presets (7/30/90 days) plus a custom date range.
export function useReportingPeriod() {
  const { state, dispatch } = useReportView();

  const setPreset = useCallback(
    (preset: PeriodPreset) => {
      if (preset === 'custom') {
        // Keep any existing custom dates; PeriodPicker supplies them via setCustomRange.
        dispatch({ type: 'SET_PERIOD', period: { ...state.period, preset: 'custom' } });
      } else {
        dispatch({ type: 'SET_PERIOD', period: { preset, from: '', to: '' } });
      }
    },
    [dispatch, state.period],
  );

  const setCustomRange = useCallback(
    (from: string, to: string) => {
      dispatch({ type: 'SET_PERIOD', period: { preset: 'custom', from, to } });
    },
    [dispatch],
  );

  return { period: state.period, setPreset, setCustomRange };
}
