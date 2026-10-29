import { formatDistanceToNow } from "date-fns";
import { ArrowUpRight, Newspaper } from "@/components/icons";
import type { Locale } from '@/lib/i18n';
import { translate } from '@/lib/i18n';
import { zhCN } from 'date-fns/locale';

export default function NewsList({ news, locale = 'en' }: { news: MarketNewsArticle[]; locale?: Locale }) {
    const t = (source: string) => translate(locale, source);
    if (news.length === 0) {
        return (
            <div className="empty-state">
                <span className="empty-icon"><Newspaper className="size-5" /></span>
                <h3>{t('No recent news')}</h3>
                <p>{t('Nothing published in the last few days for these symbols.')}</p>
            </div>
        );
    }

    return (
        <ul className="row-list">
            {news.map((item) => (
                <li key={`${item.id}-${item.url}`}>
                    <a data-testid={`news-${item.id}`} href={item.url} target="_blank" rel="noopener noreferrer" className="group flex items-start gap-3 px-3 py-3 transition-colors hover:bg-hover/50">
                        <span className="pill mono mt-0.5 w-16 justify-center">{item.related || 'MKT'}</span>
                        <span className="min-w-0 flex-1">
                            <span className="line-clamp-2 font-semibold text-foreground group-hover:text-brand-ink transition-colors">{item.headline}</span>
                            <span className="mt-1 block truncate text-[12.5px] text-faint">
                                {item.source}{item.datetime ? ` · ${formatDistanceToNow(item.datetime * 1000, { addSuffix: true, locale: locale === 'zh-CN' ? zhCN : undefined })}` : ''}
                            </span>
                        </span>
                        <ArrowUpRight className="mt-1 size-4 flex-none text-faint opacity-0 transition-opacity group-hover:opacity-100" />
                    </a>
                </li>
            ))}
        </ul>
    );
}
