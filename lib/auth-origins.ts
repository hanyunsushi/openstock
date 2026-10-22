export function authEntryForHost(host:string|null, standalone:string|undefined, consoleUrl:string|undefined) {
    if (standalone && host === new URL(standalone).host) return 'standalone';
    if (consoleUrl && host === new URL(consoleUrl).host) return 'console';
    throw new Error('Unrecognized OpenStock host.');
}
export function isMutationOriginAllowed(headers:Headers, standalone:string|undefined, consoleUrl:string|undefined) {
    const origin=headers.get('origin');
    if(!origin)return false;
    try {
        const allowed=[standalone,consoleUrl].filter(Boolean).map(value=>new URL(value!).origin);
        return allowed.includes(origin)&&new URL(origin).host===headers.get('host');
    } catch { return false; }
}
