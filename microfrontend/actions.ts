import type { ProfileInput } from '@/lib/actions/profile.actions';

const API = '/api/openstock/microfrontend';
export async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetch(`${API}${path}`, { credentials: 'same-origin', cache: 'no-store', signal:AbortSignal.timeout(30_000), ...init });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || 'Request failed.');
    return body;
}
const post = <T,>(path: string, body: unknown) => request<T>(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
export const searchStocks = (q = '') => request<StockWithWatchlistStatus[]>(`/search?q=${encodeURIComponent(q)}`);
export const addToWatchlist = (symbol: string, company: string) => post('/watchlist', { symbol, company });
export const removeFromWatchlist = (symbol: string) => request(`/watchlist?symbol=${encodeURIComponent(symbol)}`, { method: 'DELETE' });
export const updateProfile = (input: ProfileInput) => post<{success: boolean; error?: string}>('/profile', input);
export const saveBinanceConnection = (input: { apiKey: string; apiSecret: string }) => post<{success: boolean; error: string}>('/binance', input);
export const disconnectBinance = () => request<{success: boolean; error: string}>('/binance', { method: 'DELETE' });
export const createAlert = (input: { symbol: string; targetPrice: number; condition: 'ABOVE' | 'BELOW' }) => post('/alerts', input);
export const deleteAlert = (id: string) => request(`/alerts?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
export const signInWithAuthentik = () => post<{success: boolean; url?: string; error?: string}>('/sign-in', {});
