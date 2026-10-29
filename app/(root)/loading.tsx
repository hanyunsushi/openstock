import { getLocale } from '@/lib/locale.server';
import { translate } from '@/lib/i18n';
import LoadingIndicator from '@/components/LoadingIndicator';
// 加载反馈：保留导航外壳，在实际页面等待期间提供状态说明。
export default async function Loading() {
    const label = translate(await getLocale(), 'Loading');
    return <div className="empty-state min-h-[50dvh]" role="status" aria-busy="true" data-page-preparing="true"><LoadingIndicator /><span>{label}</span></div>;
}
