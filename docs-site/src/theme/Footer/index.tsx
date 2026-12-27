import {Languages, useSite} from '@site/src/components/SiteHeader';

export default function Footer() {
  const {foot, langs} = useSite();
  return <footer className="fc-bottom"><div className="fc-footer">
    {foot}<nav aria-label={langs}><Languages/></nav>
  </div></footer>;
}
