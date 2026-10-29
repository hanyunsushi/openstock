import { cn } from '@/lib/utils';

// 加载反馈：请求驱动的 3×3 DotMatrix；不表示已知进度。
export default function LoadingIndicator({
    small = false,
    className,
}: {
    small?: boolean;
    className?: string;
}) {
    return (
        <span
            className={cn('dot-matrix', small && 'is-small', className)}
            aria-hidden="true"
        >
            {Array.from({ length: 9 }, (_, i) => (
                <span
                    key={i}
                    style={{
                        animationDelay: `${-(((i % 3) + Math.floor(i / 3)) / 4)}s`,
                    }}
                />
            ))}
        </span>
    );
}
