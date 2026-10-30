import { type ComponentType, type SVGProps } from 'react';
import glyphs from './sf-glyphs.json';
import { github } from './brand';

export type IconProps = SVGProps<SVGSVGElement> & { selected?: boolean; size?: number | string };
export type IconComponent = ComponentType<IconProps>;
type SymbolName = keyof typeof glyphs;
// 卡片SVG：SF Symbols Regular真实默认/Fill原轮廓，保留独立viewBox、比例和path属性。
// 仅本地Apple平台设计实现；图形的Apple适用条款独立于封装代码许可。
function icon(name: SymbolName, filledName: SymbolName): IconComponent {
    function Icon({ selected = false, size = 16, ...props }: IconProps) {
        const current = selected ? filledName : name;
        const symbol = glyphs[current];
        return <svg width={size} height={size} viewBox={symbol.viewBox} fill="currentColor" stroke="none"
            preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false" {...props}
            data-icon-library="SF Symbols" data-icon-export={`sf${current}`} data-icon-name={current}
            data-icon-weight="Regular" data-icon-variant={selected ? 'filled' : 'outline'}>
            {symbol.paths.map((path, index) => <path key={index} {...path} fill="currentColor" />)}
        </svg>;
    }
    Icon.displayName = name;
    return Icon;
}
export const LayoutDashboard = icon('ChartLineUptrendXyaxisCircle', 'ChartLineUptrendXyaxisCircleFill');
export const Star = icon('Bookmark', 'BookmarkFill');
export const WalletCards = icon('WalletBifold', 'WalletBifoldFill');
export const LifeBuoy = icon('Lifepreserver', 'LifepreserverFill');
export const Code2 = icon('TextDocument', 'TextDocumentFill');
export const Code = icon('TextDocument', 'TextDocumentFill');
export const Info = icon('TextBubble', 'TextBubbleFill');
export const BookOpen = icon('BookClosed', 'BookClosedFill');
export const LogOut = icon('RectanglePortraitAndArrowRight', 'RectanglePortraitAndArrowRightFill');
export const LogIn = icon('ArrowRightToLineCircle', 'ArrowRightToLineCircleFill');
export const PanelLeftClose = icon('ChevronLeftCircle', 'ChevronLeftCircleFill');
export const Menu = icon('Line3HorizontalCircle', 'Line3HorizontalCircleFill');
export const Search = icon('MagnifyingglassCircle', 'MagnifyingglassCircleFill');
export const SearchIcon = icon('MagnifyingglassCircle', 'MagnifyingglassCircleFill');
export const Bell = icon('Bell', 'BellFill');
export const BellRing = icon('BellAndWavesLeftAndRight', 'BellAndWavesLeftAndRightFill');
export const ShieldAlert = icon('CircleBadgeExclamationmark', 'CircleBadgeExclamationmarkFill');
export const ShieldCheck = icon('CheckmarkShield', 'CheckmarkShieldFill');
export const CalendarClock = icon('CalendarCircle', 'CalendarCircleFill');
export const Gauge = icon('GaugeWithNeedle', 'GaugeWithNeedleFill');
export const Landmark = icon('Building2', 'Building2Fill');
export const LineChart = icon('ChartLineUptrendXyaxisCircle', 'ChartLineUptrendXyaxisCircleFill');
export const CandlestickChart = icon('ChartLineUptrendXyaxisCircle', 'ChartLineUptrendXyaxisCircleFill');
export const BarChart2 = icon('ChartLineUptrendXyaxisCircle', 'ChartLineUptrendXyaxisCircleFill');
export const Clock = icon('Clock', 'ClockFill');
export const Mail = icon('Envelope', 'EnvelopeFill');
export const MailOpen = icon('EnvelopeOpen', 'EnvelopeOpenFill');
export const Settings2 = icon('Gearshape', 'GearshapeFill');
export const KeyRound = icon('Key', 'KeyFill');
export const Link2Off = icon('KeySlash', 'KeySlashFill');
export const AlertTriangle = icon('CircleBadgeExclamationmark', 'CircleBadgeExclamationmarkFill');
export const Globe = icon('Globe', 'GlobeFill');
export const Heart = icon('Heart', 'HeartFill');
export const MessageCircle = icon('BubbleLeft', 'BubbleLeftFill');
export const MessagesSquare = icon('TextBubble', 'TextBubbleFill');
export const Grid3x3 = icon('GridCircle', 'GridCircleFill');
export const Command = icon('MagnifyingglassCircle', 'MagnifyingglassCircleFill');
export const Newspaper = icon('Newspaper', 'NewspaperFill');
export const UserRound = icon('PersonCropCircle', 'PersonCropCircleFill');
export const RefreshCw = icon('ArrowClockwiseCircle', 'ArrowClockwiseCircleFill');
export const Trash2 = icon('Trash', 'TrashFill');
export const Maximize2 = icon('ArrowUpLeftAndArrowDownRightRectangle', 'ArrowUpLeftAndArrowDownRightRectangleFill');
export const Minimize2 = icon('ArrowDownRightAndArrowUpLeftRectangle', 'ArrowDownRightAndArrowUpLeftRectangleFill');
export const Language = icon('CharacterBubble', 'CharacterBubbleFill');
export const Plus = icon('PlusCircle', 'PlusCircleFill');
export const X = icon('XmarkCircle', 'XmarkCircleFill');
export const XIcon = icon('XmarkCircle', 'XmarkCircleFill');
export const Check = icon('CheckmarkCircle', 'CheckmarkCircleFill');
export const CheckIcon = icon('CheckmarkCircle', 'CheckmarkCircleFill');
export const CircleIcon = icon('Circle', 'CircleFill');

// 方向箭头：沿既有单变体几何；不加外圈、不切Fill。Lucide ISC许可见同目录说明。
function direction(name: string, paths: string[]): IconComponent {
    function Direction({ selected: _selected, size = 16, ...props }: IconProps) {
        void _selected;
        return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
            strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...props}
            data-icon-library="Lucide" data-icon-name={name} data-icon-variant="direction">
            {paths.map((d, i) => <path d={d} key={i} />)}
        </svg>;
    }
    return Direction;
}
export const ArrowUpRight = direction('arrow-up-right', ['M7 7h10v10','M7 17 17 7']);
export const ArrowDownRight = direction('arrow-down-right', ['M7 7 17 17','M17 7v10H7']);
export const ChevronRight = direction('chevron-right', ['m9 18 6-6-6-6']);
export const ChevronRightIcon = ChevronRight;
export const ChevronDown = direction('chevron-down', ['m6 9 6 6 6-6']);
export const ChevronDownIcon = ChevronDown;
export const ChevronUpIcon = direction('chevron-up', ['m18 15-6-6-6 6']);
export const ChevronsUpDown = direction('chevrons-up-down', ['m7 15 5 5 5-5','m7 9 5-5 5 5']);
export const MoveVertical = direction('move-vertical', ['m18 8-6-6-6 6','M12 2v20','m6 16 6 6 6-6']);
export function Github({ selected: _selected, size = 16, ...props }: IconProps) {
    void _selected;
    return <svg width={size} height={size} viewBox="0 0 512 512" fill="currentColor" aria-hidden="true" focusable="false" {...props}
        data-icon-library="Ionicons brand" data-icon-name="logo-github"
        dangerouslySetInnerHTML={{__html: github.slice(github.indexOf('>')+1, github.lastIndexOf('</svg>'))}} />;
}
