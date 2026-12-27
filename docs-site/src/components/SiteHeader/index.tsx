import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {useLocation} from '@docusaurus/router';

type Settings = {
  published: [string, string][];
  nav: string[];
  foot: string;
  theme: string;
  menu: string;
  langs: string;
  usesEnglishContent: boolean;
};

export function useSite() {
  const {siteConfig, i18n: {currentLocale: locale}} = useDocusaurusContext();
  const settings = siteConfig.customFields as Settings;
  const prefix = locale === 'ko' ? '' : '/' + locale;
  const home = settings.published.some(([id]) => id === locale) ? prefix + '/' : '/en/';
  return {...settings, locale, prefix, home};
}

export function Languages() {
  const {published, locale, prefix} = useSite();
  const {pathname} = useLocation();
  const path = pathname.slice(prefix.length);
  return <>{published.map(([id, label]) => {
    const target = ['ko', 'en', 'ja', 'zh-Hans', 'id', 'es'].includes(id) ? path : '/';
    return <a key={id} lang={id} href={(id === 'ko' ? '' : '/' + id) + target}
      aria-current={id === locale ? 'page' : undefined} onClick={() => {
        try {localStorage.setItem('firecrab-language', id)} catch { /* storage disabled */ }
      }}>{label}</a>;
  })}</>;
}
