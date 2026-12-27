import {themes as prismThemes} from 'prism-react-renderer';
import type {Config} from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';
import {existsSync} from 'node:fs';
import {join} from 'node:path';
import labels from '../site/languages.json';
import en from '../site/i18n/en.json';
import ko from '../site/i18n/ko.json';

// Keep the original docs and blog routes available even while translations are prepared.
const editUrl = 'https://github.com/SteelCrab/firecrab-page/tree/main/docs-site/';
const locales = ['ko', 'en', 'ja', 'zh-Hans', 'id', 'es'];
const currentLocale = process.env.DOCUSAURUS_CURRENT_LOCALE ?? 'ko';
const currentCode = currentLocale === 'zh-Hans' ? 'zh' : currentLocale;
type Code = 'ko' | 'en' | 'ja' | 'zh' | 'id' | 'es';
const tx = (strings: Record<Code, string>) => strings[currentCode as Code];
const published = Object.entries(labels).filter(([id]) =>
  existsSync(join(__dirname, '../site/i18n', id + '.json')));
const {nav, theme, foot, langs, menu} = currentLocale === 'ko' ? ko : en;
const usesEnglishContent = currentLocale !== 'ko' && currentLocale !== 'en';
const docsPath = usesEnglishContent ? 'i18n/en/docusaurus-plugin-content-docs/current' : 'docs';
const blogPath = usesEnglishContent ? 'i18n/en/docusaurus-plugin-content-blog' : 'blog';

const blogTitle = tx({
  ko: 'FireCrab 블로그',
  en: 'FireCrab Blog',
  ja: 'FireCrab ブログ',
  zh: 'FireCrab 博客',
  id: 'Blog FireCrab',
  es: 'Blog de FireCrab',
});
const blogDescription = tx({
  ko: 'FireCrab 개발 기록과 릴리스 소식',
  en: 'Development notes and release news for FireCrab',
  ja: 'FireCrab の開発記録とリリース情報',
  zh: 'FireCrab 开发记录与发布动态',
  id: 'Catatan pengembangan dan kabar rilis FireCrab',
  es: 'Notas de desarrollo y novedades de versiones de FireCrab',
});
const blogSidebarTitle = tx({
  ko: '최근 글',
  en: 'Recent posts',
  ja: '最近の投稿',
  zh: '近期文章',
  id: 'Postingan terbaru',
  es: 'Entradas recientes',
});

const config: Config = {
  title: 'Firecrab',
  tagline: '내 컴퓨터에서 쓰는 가벼운 리눅스',
  // 랜딩(index.html)의 <link rel="icon"> 과 같은 파일이어야 탭 아이콘이 통일된다.
  favicon: 'img/firecrab-icon.png',

  storage: {namespace: false},
  future: {
    v4: true, // Improve compatibility with the upcoming Docusaurus v4
  },

  url: 'https://firecrab.dev',
  baseUrl: '/',

  organizationName: 'SteelCrab',
  projectName: 'firecrab-page',

  onBrokenLinks: 'throw',

  customFields: {published, nav, theme, foot, langs, menu, usesEnglishContent},

  // 블로그·문서 아키텍처 다이어그램용. ```mermaid 코드 블록을 렌더한다.
  markdown: {
    mermaid: true,
  },
  themes: ['@docusaurus/theme-mermaid'],

  i18n: {
    defaultLocale: 'ko',
    locales,
    localeConfigs: Object.fromEntries(locales.map(id => [id, {
      label: labels[id as keyof typeof labels], htmlLang: id,
    }])),
  },

  presets: [
    [
      'classic',
      {
        docs: {
          path: docsPath,
          routeBasePath: '/docs',
          sidebarPath: './sidebars.ts',
          editUrl,
          // An English page links to its English source, not to the Korean one.
          editLocalizedFiles: true,
        },
        blog: {
          path: blogPath,
          routeBasePath: '/blog',
          showReadingTime: true,
          blogTitle,
          blogDescription,
          blogSidebarTitle,
          // 기본값 5면 최신 글만 남고 7월 글이 사이드바에서 빠진다.
          blogSidebarCount: 'ALL',
          // 최신 작성일 우선. 같은 시각이면 파일 경로로 안정 정렬.
          sortPosts: 'descending',
          processBlogPosts: async ({blogPosts}) =>
            [...blogPosts].sort((a, b) => {
              const byDate =
                b.metadata.date.getTime() - a.metadata.date.getTime();
              if (byDate !== 0) {
                return byDate;
              }
              return b.metadata.source.localeCompare(a.metadata.source);
            }),
          editUrl,
          editLocalizedFiles: true,
          feedOptions: {
            type: ['rss', 'atom'],
            // 지정하지 않으면 로케일과 무관하게 "<siteTitle> Blog"가 쓰인다.
            title: blogTitle,
            description: blogDescription,
            xslt: true,
          },
          onInlineTags: 'warn',
          onInlineAuthors: 'warn',
          onUntruncatedBlogPosts: 'warn',
        },
        theme: {
          customCss: './src/css/custom.css',
        },
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    image: 'img/og.png',
    colorMode: {defaultMode: 'light', respectPrefersColorScheme: true},
    navbar: {
      title: 'Firecrab',
      items: [{to: '/docs', label: nav[1]}, {to: '/blog', label: nav[2]}],
    },
    footer: {copyright: foot},
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
