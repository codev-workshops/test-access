import { useCallback, useRef } from 'react';
import { clientConfig } from '@/config/env';
import { cancellableDelay } from '@/lib/delay';
import { useReportView } from '../state/ReportViewProvider';
import { activeScope } from '../state/selectors';
import type { DrillNode, DrilldownAspect } from '../state/types';

// Drives drill-down navigation. Every drill-in passes through a configurable,
// cancellable simulated loading delay (default 2000 ms) so the loading effect is
// visible before the target scope renders. The delay is timing-only and never
// changes data. Back-navigation is immediate.
export function useDrilldown() {
  const { state, dispatch } = useReportView();
  const cancelRef = useRef<() => void>(() => {});

  const drill = useCallback(
    (target: DrillNode) => {
      cancelRef.current();
      dispatch({ type: 'START_DRILL', target });
      const { promise, cancel } = cancellableDelay(clientConfig.drilldownDelayMs);
      cancelRef.current = cancel;
      void promise.then((completed) => {
        if (completed) dispatch({ type: 'COMMIT_DRILL', target });
      });
    },
    [dispatch],
  );

  const drillToOrganization = useCallback(
    (id: string, label: string) => drill({ level: 'organization', id, label }),
    [drill],
  );

  const drillToUser = useCallback(
    (id: string, label: string) => drill({ level: 'user', id, label }),
    [drill],
  );

  const navigateToIndex = useCallback(
    (index: number) => {
      cancelRef.current();
      dispatch({ type: 'NAVIGATE_TO_INDEX', index });
    },
    [dispatch],
  );

  const reset = useCallback(() => {
    cancelRef.current();
    dispatch({ type: 'RESET' });
  }, [dispatch]);

  const setAspect = useCallback(
    (aspect: DrilldownAspect) => dispatch({ type: 'SET_ASPECT', aspect }),
    [dispatch],
  );

  return {
    drillPath: state.drillPath,
    active: activeScope(state),
    aspect: state.aspect,
    isDrilling: state.isDrilling,
    pendingTarget: state.pendingTarget,
    drillToOrganization,
    drillToUser,
    navigateToIndex,
    reset,
    setAspect,
  };
}
