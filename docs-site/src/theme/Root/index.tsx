import type {ReactNode} from 'react';
import {useSite} from '@site/src/components/SiteHeader';

export default function Root({children}: {children: ReactNode}) {
  const {usesEnglishContent} = useSite();
  return <>{usesEnglishContent && <aside className="fc-note" lang="en">This page is available in English.</aside>}{children}</>;
}
