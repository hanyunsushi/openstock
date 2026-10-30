// Canonical mainland listings shared by quote routing, holdings and asset identity.
export function normalizeChinaSymbol(input: string): string | null {
    const match = /^(?:(\d{6})\.(SS|SH|SZ|CN)|(SSE|SZSE):(\d{6}))$/.exec(input.trim().toUpperCase());
    if (!match) return null;
    const code = match[1] || match[4];
    const exchange = /^[56]\d{5}$/.test(code) ? 'SSE' : /^(?:[03]\d{5}|159\d{3})$/.test(code) ? 'SZSE' : null;
    if (!exchange) return null;
    const supplied = match[3] || (match[2] === 'SZ' ? 'SZSE' : match[2] === 'CN' ? exchange : 'SSE');
    return supplied === exchange ? `${exchange}:${code}` : null;
}
