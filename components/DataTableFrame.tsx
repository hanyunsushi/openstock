'use client';

import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

// 展示信息模块：18px 外圆角和 8/12px 内距；色带跟随真实表头，不改变列宽。
export default function DataTableFrame({ children, className, preparing = false }: {
    children: ReactNode;
    className?: string;
    preparing?: boolean;
}) {
    const ref = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => {
        const frame = ref.current;
        const head = frame?.querySelector('thead');
        if (!frame || !head) return;
        const measure = () => frame.style.setProperty('--table-header-bottom', `${head.getBoundingClientRect().bottom - frame.getBoundingClientRect().top}px`);
        const resize = new ResizeObserver(measure);
        resize.observe(frame);
        resize.observe(head);
        measure();
        return () => resize.disconnect();
    }, []);
    return <div ref={ref} className="data-table-frame" data-page-preparing={preparing ? 'true' : undefined}>
        <div className={cn('table-scroll', className)}>{children}</div>
    </div>;
}
