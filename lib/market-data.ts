// How fresh market numbers are. Safe to import from client components (no keys here).
//
//   cached   Quotes refresh hourly and are shared through the data cache.
//   realtime Quotes refresh every 15 seconds; configure provider keys on the server.
export type DataMode = 'cached' | 'realtime';

export const DATA_MODE: DataMode = process.env.NEXT_PUBLIC_OPENSTOCK_DATA_MODE === 'realtime' ? 'realtime' : 'cached';

export const QUOTE_TTL_SECONDS = DATA_MODE === 'realtime' ? 15 : 3600;

export const isRealtime = DATA_MODE === 'realtime';

// The existing alert checker is enabled only when realtime quote refresh is selected.
export const alertsEnabled = isRealtime;
