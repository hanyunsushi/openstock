'use client';

import {
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    type ReactNode,
} from 'react';
import { cn } from '@/lib/utils';

/** One measured surface per group. Labels, scrolling and font changes use real geometry. */
export default function FollowingSurface({
    selected,
    children,
    className,
    label,
    as: Tag = 'div',
    underline = false,
}: {
    selected: string;
    children: ReactNode;
    className?: string;
    label?: string;
    as?: 'div' | 'nav';
    underline?: boolean;
}) {
    const ref = useRef<HTMLDivElement>(null);
    const [hovered, setHovered] = useState<string | null>(null);
    const [focused, setFocused] = useState<string | null>(null);
    const [box, setBox] = useState<{ x: number; width: number } | null>(null);
    const [canAnimate, setCanAnimate] = useState(false);
    useEffect(() => {
        let second = 0;
        const first = requestAnimationFrame(() => {
            second = requestAnimationFrame(() => setCanAnimate(true));
        });
        return () => {
            cancelAnimationFrame(first);
            cancelAnimationFrame(second);
        };
    }, []);
    const target = underline ? selected : (hovered ?? focused ?? selected);
    useLayoutEffect(() => {
        const root = ref.current;
        if (!root) return;
        let disposed = false;
        const measure = () => {
            if (disposed) return;
            const option = Array.from(
                root.querySelectorAll<HTMLElement>('[data-follow-key]')
            ).find((el) => el.dataset.followKey === target);
            if (!option) {
                setBox(null);
                return;
            }
            const a = option.getBoundingClientRect(),
                b = root.getBoundingClientRect();
            setBox((previous) => {
                const next = {
                    x: a.left - b.left + root.scrollLeft,
                    width: a.width,
                };
                return previous?.x === next.x && previous.width === next.width
                    ? previous
                    : next;
            });
        };
        measure();
        const resize = new ResizeObserver(measure);
        resize.observe(root);
        root.querySelectorAll<HTMLElement>('[data-follow-key]').forEach((el) =>
            resize.observe(el)
        );
        root.addEventListener('scroll', measure, { passive: true });
        void document.fonts.ready.then(measure);
        return () => {
            disposed = true;
            resize.disconnect();
            root.removeEventListener('scroll', measure);
        };
    }, [target, children]);
    const keyOf = (target: EventTarget | null) =>
        target instanceof Element
            ? (target.closest<HTMLElement>('[data-follow-key]')?.dataset
                  .followKey ?? null)
            : null;
    return (
        <Tag
            ref={ref}
            aria-label={label}
            className={cn('following-track', className)}
            onPointerMove={(event) => {
                if (event.pointerType !== 'touch')
                    setHovered(keyOf(event.target));
            }}
            onPointerLeave={() => setHovered(null)}
            onFocusCapture={(event) => setFocused(keyOf(event.target))}
            onBlurCapture={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget))
                    setFocused(null);
            }}
        >
            <span
                aria-hidden="true"
                className={cn('following-surface', underline && 'is-underline')}
                data-ready={canAnimate && !!box}
                style={{
                    width: box?.width ?? 0,
                    transform: `translateX(${box?.x ?? 0}px)`,
                    opacity: box ? 1 : 0,
                }}
            />
            {children}
        </Tag>
    );
}
