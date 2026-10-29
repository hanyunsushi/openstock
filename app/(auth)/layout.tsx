import { redirect } from 'next/navigation';
import { getSession } from '@/lib/better-auth/auth';
import AuthLayoutView from '@/components/views/AuthLayoutView';

export default async function Layout({ children }: { children: React.ReactNode }) {
    const session = await getSession();
    if (session?.user) redirect('/dashboard');
    return <AuthLayoutView year={new Date().getFullYear()}>{children}</AuthLayoutView>;
}
