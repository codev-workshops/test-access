// Selects the active data provider based on configuration.

import { getConfig } from '../config/env';
import type { DataProvider } from './types';
import { sampleDataProvider } from './sampleData';
import { devinDataProvider } from './devinClient';

export function getProvider(): DataProvider {
  return getConfig().dataSource === 'live' ? devinDataProvider : sampleDataProvider;
}
