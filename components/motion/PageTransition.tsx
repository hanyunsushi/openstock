'use client';

import {
    createContext,
    useContext,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    type ReactNode,
} from 'react';
import LoadingIndicator from '@/components/LoadingIndicator';
import { useLocale } from '@/components/LocaleProvider';
import { useReducedMotion } from './useReducedMotion';
import { cn } from '@/lib/utils';

const PreparingContext = createContext(false);
export const usePageReady = () => !useContext(PreparingContext);
const ease = 'cubic-bezier(.16,1,.3,1)';

export default function PageTransition({
    routeKey,
    children,
    className,
}: {
    routeKey: string;
    children: ReactNode;
    className?: string;
}) {
    return (
        <PreparedPage key={routeKey} className={className}>
            {children}
        </PreparedPage>
    );
}

function PreparedPage({
    children,
    className,
}: {
    children: ReactNode;
    className?: string;
}) {
    const parentPreparing = useContext(PreparingContext);
    const [delegated] = useState(parentPreparing);
    const [phase, setPhase] = useState<'preparing' | 'revealing' | 'ready'>(
        delegated ? 'ready' : 'preparing'
    );
    const root = useRef<HTMLDivElement>(null);
    const loader = useRef<HTMLDivElement>(null);
    const content = useRef<HTMLDivElement>(null);
    const reduce = useReducedMotion();
    const reduceRef = useRef(reduce);
    reduceRef.current = reduce;
    const animations = useRef<Animation[]>([]);
    const { t } = useLocale();
    useLayoutEffect(() => {
        if (phase !== 'preparing') return;
        const element = root.current!;
        const position = () => {
            if (!loader.current) return;
            const rect = element.getBoundingClientRect();
            const workspace = element
                .closest('.workspace')
                ?.getBoundingClientRect();
            const top = Math.max(rect.top, workspace?.top ?? 0, 0);
            const bottom = Math.min(
                rect.bottom,
                workspace?.bottom ?? innerHeight,
                innerHeight
            );
            loader.current.style.top = `${Math.max(0, (top + bottom) / 2 - rect.top)}px`;
        };
        position();
        const resize = new ResizeObserver(position);
        resize.observe(element);
        window.addEventListener('resize', position);
        document.addEventListener('scroll', position, true);
        return () => {
            resize.disconnect();
            window.removeEventListener('resize', position);
            document.removeEventListener('scroll', position, true);
        };
    }, [phase]);
    useEffect(() => {
        if (delegated) return;
        const host = content.current!;
        let cancelled = false,
            frame = 0;
        const timers = new Set<ReturnType<typeof setTimeout>>();
        const nextFrame = () =>
            new Promise<void>((resolve) => {
                frame = requestAnimationFrame(() => resolve());
            });
        const bounded = (promise: Promise<unknown>, ms: number) =>
            Promise.race([
                promise,
                new Promise<void>((resolve) => {
                    const timer = setTimeout(() => {
                        timers.delete(timer);
                        resolve();
                    }, ms);
                    timers.add(timer);
                }),
            ]);
        const busy = () => !!host.querySelector('[data-page-preparing="true"]');
        const finish = () => {
            animations.current.forEach((animation) => animation.cancel());
            animations.current = [];
            if (cancelled) return;
            setPhase('ready');
            root.current?.dispatchEvent(
                new CustomEvent('openstock-page-ready', { bubbles: true })
            );
        };
        const prepare = async () => {
            // A zero pending count must survive two paints, including nested fetches mounted by a response.
            do {
                await nextFrame();
                if (cancelled) return;
                if (busy()) continue;
                await nextFrame();
                if (cancelled) return;
                if (!busy()) break;
            } while (!cancelled);
            await bounded(document.fonts.ready, 1800);
            if (cancelled) return;
            const media = Array.from(
                host.querySelectorAll<HTMLImageElement>('img')
            )
                .filter((img) => !img.complete && img.loading !== 'lazy')
                .slice(0, 8);
            await bounded(
                Promise.all(media.map((img) => img.decode().catch(() => {}))),
                1600
            );
            if (cancelled) return;
            while (busy() && !cancelled) await nextFrame();
            if (cancelled) return;
            // Remove the loader, then allow a full paint before beginning the reveal.
            setPhase('revealing');
            await nextFrame();
            await nextFrame();
            if (cancelled) return;
            if (reduceRef.current) {
                finish();
                return;
            }
            const blocks = Array.from(host.children) as HTMLElement[];
            const titles = Array.from(
                host.querySelectorAll<HTMLElement>(
                    'h1,h2,.page-sub,.section-sub'
                )
            );
            const add = (
                element: Element,
                keyframes: Keyframe[],
                duration: number,
                delay: number
            ) => {
                const animation = element.animate(keyframes, {
                    duration,
                    delay,
                    easing: ease,
                    fill: 'both',
                });
                animations.current.push(animation);
                return animation.finished.catch(() => {});
            };
            const cover = root.current?.querySelector('.page-reveal-cover');
            const jobs: Promise<unknown>[] = [];
            if (cover)
                jobs.push(add(cover, [{ opacity: 1 }, { opacity: 0 }], 189, 0));
            blocks.forEach((block, i) =>
                jobs.push(
                    add(
                        block,
                        [
                            { clipPath: 'inset(0 0 100% 0)' },
                            { clipPath: 'inset(0 0 0% 0)' },
                        ],
                        1008,
                        50 + i * 38
                    )
                )
            );
            titles.forEach((title, i) =>
                jobs.push(
                    add(
                        title,
                        [
                            { transform: 'translateY(100%)', opacity: 0 },
                            { transform: 'translateY(0)', opacity: 1 },
                        ],
                        1008,
                        176 + i * 16
                    )
                )
            );
            await Promise.all(jobs);
            finish();
        };
        void prepare();
        return () => {
            cancelled = true;
            cancelAnimationFrame(frame);
            timers.forEach(clearTimeout);
            animations.current.forEach((animation) => animation.cancel());
            animations.current = [];
        };
    }, [delegated]);
    useEffect(() => {
        if (reduce && phase === 'revealing' && animations.current.length) {
            animations.current.forEach((animation) => animation.finish());
        }
    }, [reduce, phase]);
    return (
        <PreparingContext.Provider value={parentPreparing || phase !== 'ready'}>
            <div
                ref={root}
                className={cn('page-transition', className)}
                data-page-phase={phase}
                aria-busy={phase === 'preparing'}
            >
                <div
                    ref={content}
                    className="page-transition-content"
                    inert={phase === 'preparing' || undefined}
                >
                    {children}
                </div>
                {phase === 'preparing' && (
                    <div
                        ref={loader}
                        className="page-loader"
                        role="status"
                        aria-label={t('Loading')}
                    >
                        <LoadingIndicator />
                    </div>
                )}
                {phase === 'revealing' && (
                    <div className="page-reveal-cover" aria-hidden="true" />
                )}
            </div>
        </PreparingContext.Provider>
    );
}
