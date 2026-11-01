import {redirect} from 'next/navigation';
import {getSession} from '@/lib/better-auth/auth';
import {hasActiveAuthentikAdminClaim} from '@/lib/authentik';
import DataSourcesView from '@/components/views/DataSourcesView';
export default async function DataSourcesPage(){
    const session=await getSession();if(!session?.user)redirect('/sign-in');
    if(!hasActiveAuthentikAdminClaim(session.user.role,session.user.roleClaimExpiresAt))redirect('/profile');
    return <DataSourcesView/>;
}
