import {useColorMode} from '@docusaurus/theme-common';
import {useNavbarMobileSidebar} from '@docusaurus/theme-common/internal';
import {Languages, useSite} from '@site/src/components/SiteHeader';
import {GithubIcon, MenuIcon} from '@site/src/components/SiteHeader/icons';

export default function NavbarContent() {
  const {nav, menu, theme, langs, home, locale, prefix} = useSite();
  const {colorMode, setColorMode} = useColorMode();
  const sidebar = useNavbarMobileSidebar();
  return <div className="fc-header">
    <a className="brand" href={home}><img alt="" src="/icons/firecrab-icon-64.png" width="28" height="28"/>Firecrab</a>
    <a className="wide" href={home + '#install'}>{nav[0]}</a>
    <a className="wide" href={prefix + '/docs'}>{nav[1]}</a>
    <a className="wide" href={prefix + '/blog'}>{nav[2]}</a>
    <a href="https://github.com/SteelCrab/firecrab" aria-label="GitHub"><GithubIcon size={20}/></a>
    <button aria-label={theme} onClick={() => setColorMode(colorMode === 'dark' ? 'light' : 'dark')}>
      <svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M5 5l1.4 1.4M17.6 17.6 19 19M2 12h2M20 12h2M5 19l1.4-1.4M17.6 6.4 19 5"/>
      </svg>
    </button>
    <details onKeyDown={e => {if (e.key === 'Escape') e.currentTarget.open = false}}>
      <summary aria-label={langs}>{locale === 'ko' ? 'English' : '한국어'}</summary>
      <div className="choices"><Languages/></div>
    </details>
    <button className="mobile" aria-label={menu} aria-expanded={sidebar.shown} onClick={sidebar.toggle}><MenuIcon size={19}/></button>
  </div>;
}
