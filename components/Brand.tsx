import Image from 'next/image';

// 品牌标识：与Console逐字节共用白底K标志；保留OpenStock应用名称。
export default function Brand({ compact = false }: { compact?: boolean }) {
    return (
        <span className="brand-wordmark">
            <span className="brand-mark" aria-hidden="true">
                <Image
                    src="/brand/kreeper-logo.png"
                    alt=""
                    width={40}
                    height={40}
                    className="size-full object-contain"
                />
            </span>
            <span
                className={
                    compact ? 'sidebar-copy sidebar-brand-copy' : undefined
                }
            >
                OpenStock
            </span>
        </span>
    );
}
