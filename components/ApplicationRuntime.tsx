'use client';

import { createContext, useContext } from 'react';

export type ApplicationRuntime = {
    path: string;
    apiPrefix: string;
    navigate: (path: string, replace?: boolean) => void;
    refresh: () => void;
    portal: HTMLElement;
    beginPageLoading?: () => () => void;
};

export const ApplicationRuntimeContext = createContext<ApplicationRuntime | null>(null);
export const useApplicationRuntime = () => useContext(ApplicationRuntimeContext);
export function useApiPrefix() {
    return useApplicationRuntime()?.apiPrefix ?? '/api';
}
