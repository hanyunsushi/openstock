import { cn } from '@/lib/utils';

const IDENTITY_COLORS = [
    '#6155f5',
    '#cb30e0',
    '#ff2d55',
    '#00c0e8',
    '#0088ff',
    '#00c3d0',
];

// 区分-身份牌：用户名稳定分配六种身份色，与在线、权限和行情状态无关。
export default function IdentityAvatar({
    name,
    className,
}: {
    name: string;
    className?: string;
}) {
    let identity = 0;
    for (let i = 0; i < name.length; i++)
        identity = (identity * 31 + name.charCodeAt(i)) % 360;
    const color = IDENTITY_COLORS[identity % IDENTITY_COLORS.length];
    return (
        <span
            aria-hidden="true"
            className={cn('identity-avatar', className)}
            style={{
                color,
                background: `color-mix(in srgb, ${color} 12%, white)`,
            }}
        >
            {name.charAt(0).toUpperCase() || '?'}
        </span>
    );
}
