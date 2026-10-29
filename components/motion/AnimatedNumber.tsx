'use client';

import { useEffect, useRef, useState } from 'react';
import { usePageReady } from './PageTransition';
import { useReducedMotion } from './useReducedMotion';

/** Real values only; begin after reveal and continue from the current value on updates. */
export default function AnimatedNumber({
    value,
    format,
}: {
    value: number;
    format: (value: number) => string;
}) {
    const ready = usePageReady();
    const reduce = useReducedMotion();
    const target = Number.isFinite(value) ? value : 0;
    const current = useRef(0);
    const [display, setDisplay] = useState(0);
    useEffect(() => {
        if (!ready) return;
        if (reduce) {
            current.current = target;
            setDisplay(target);
            return;
        }
        const start = performance.now(),
            from = current.current;
        let frame = 0;
        const finish = () => {
            cancelAnimationFrame(frame);
            current.current = target;
            setDisplay(target);
        };
        const tick = (time: number) => {
            const progress = Math.min(1, (time - start) / 650);
            current.current =
                from + (target - from) * (1 - (1 - progress) ** 3);
            setDisplay(current.current);
            if (progress < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        const fallback = setTimeout(finish, 770);
        return () => {
            cancelAnimationFrame(frame);
            clearTimeout(fallback);
        };
    }, [target, ready, reduce]);
    return (
        <span aria-label={format(target)}>
            <span aria-hidden="true">{format(reduce ? target : display)}</span>
        </span>
    );
}
