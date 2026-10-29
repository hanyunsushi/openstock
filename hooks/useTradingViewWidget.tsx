'use client';
import { useEffect, useRef, useState } from 'react';

// Mounts a TradingView embed once per script + config. Size changes (e.g. fullscreen) must not
// re-run this: re-creating the embed wipes indicators the user added.
const useTradingViewWidget = (
    scriptUrl: string,
    config: Record<string, unknown>
) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const serializedConfig = JSON.stringify(config);
    const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(
        'loading'
    );
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;
        let disposed = false;
        setStatus('loading');
        const listeners = new Map<HTMLIFrameElement, () => void>();
        const ready = () => {
            if (!disposed) {
                clearTimeout(timeout);
                setStatus('ready');
            }
        };
        const failed = () => {
            if (!disposed) {
                clearTimeout(timeout);
                setStatus('error');
            }
        };
        const timeout = setTimeout(failed, 15000);
        const observeFrames = () =>
            container.querySelectorAll('iframe').forEach((iframe) => {
                if (listeners.has(iframe)) return;
                if (!iframe.title) iframe.title = 'TradingView';
                iframe.addEventListener('load', ready, { once: true });
                listeners.set(iframe, ready);
            });
        const observer = new MutationObserver(observeFrames);
        observer.observe(container, { childList: true, subtree: true });

        container.innerHTML =
            '<div class="tradingview-widget-container__widget" style="width: 100%; height: 100%;"></div>';

        const script = document.createElement('script');
        script.src = scriptUrl;
        script.async = true;
        script.innerHTML = serializedConfig;
        script.addEventListener('error', failed);
        container.appendChild(script);

        return () => {
            disposed = true;
            clearTimeout(timeout);
            observer.disconnect();
            listeners.forEach((listener, iframe) =>
                iframe.removeEventListener('load', listener)
            );
            script.removeEventListener('error', failed);
            container.innerHTML = '';
        };
    }, [scriptUrl, serializedConfig, attempt]);

    return {
        containerRef,
        status,
        retry: () => setAttempt((value) => value + 1),
    };
};
export default useTradingViewWidget;
