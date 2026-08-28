import { DEFAULT_PRESET } from '@shared/constants';
import type { ReportViewState, ReportViewAction } from './types';
import { ENTERPRISE_ROOT } from './types';

export const initialReportViewState: ReportViewState = {
  period: { preset: DEFAULT_PRESET, from: '', to: '' },
  drillPath: [ENTERPRISE_ROOT],
  aspect: 'organizations',
  sort: { key: 'acu', dir: 'desc' },
  filter: { query: '' },
  isDrilling: false,
  pendingTarget: null,
};

export function reportViewReducer(
  state: ReportViewState,
  action: ReportViewAction,
): ReportViewState {
  switch (action.type) {
    case 'SET_PERIOD':
      return { ...state, period: action.period };
    case 'SET_ASPECT':
      return { ...state, aspect: action.aspect, filter: { query: '' } };
    case 'SET_SORT': {
      const dir =
        state.sort.key === action.key && state.sort.dir === 'desc' ? 'asc' : 'desc';
      return { ...state, sort: { key: action.key, dir } };
    }
    case 'SET_FILTER':
      return { ...state, filter: { query: action.query } };
    case 'START_DRILL':
      return { ...state, isDrilling: true, pendingTarget: action.target };
    case 'COMMIT_DRILL':
      return {
        ...state,
        drillPath: [...state.drillPath, action.target],
        isDrilling: false,
        pendingTarget: null,
        filter: { query: '' },
      };
    case 'CANCEL_DRILL':
      return { ...state, isDrilling: false, pendingTarget: null };
    case 'NAVIGATE_TO_INDEX':
      return {
        ...state,
        drillPath: state.drillPath.slice(0, action.index + 1),
        isDrilling: false,
        pendingTarget: null,
        filter: { query: '' },
      };
    case 'RESET':
      return {
        ...state,
        drillPath: [ENTERPRISE_ROOT],
        aspect: 'organizations',
        isDrilling: false,
        pendingTarget: null,
        filter: { query: '' },
      };
    default:
      return state;
  }
}
