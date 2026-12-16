export const SITE_NAME = 'Distractfree Note'
export const SITE_URL = 'https://notes.prolytex.com'
export const PUBLISHER = 'Prolytex'
export const DEFAULT_DESCRIPTION =
  'A free, distraction-free note editor in your browser: Markdown as you type, code highlighting, maths, exam practice and offline use. No account needed.'

export const PUBLISHED = '2026-12-16'

export const GUIDES = [
  {
    path: '/guides/markdown-shortcuts/',
    title: 'Markdown and keyboard shortcuts',
    description: 'Every Markdown shortcut, block command and keyboard shortcut in Distractfree Note, from headings and checklists to the command palette.',
  },
  {
    path: '/guides/exam-practice/',
    title: 'Practising exam questions',
    description: 'How to write exam-style questions, check answer length against the marks, and test yourself with hidden answers in Distractfree Note.',
  },
  {
    path: '/guides/code-blocks/',
    title: 'Writing code in your notes',
    description: 'Syntax-highlighted code blocks for 10 languages with auto-indent, bracket pairing and comment toggling, right inside your notes.',
  },
]

export const articleLd = ({ title, description, path }) => ({
  '@context': 'https://schema.org',
  '@type': 'TechArticle',
  headline: title,
  description,
  url: new URL(path, SITE_URL).href,
  mainEntityOfPage: new URL(path, SITE_URL).href,
  image: `${SITE_URL}/og.png`,
  inLanguage: 'en-GB',
  datePublished: PUBLISHED,
  dateModified: PUBLISHED,
  author: { '@type': 'Organization', name: PUBLISHER },
  publisher: { '@type': 'Organization', name: PUBLISHER },
})
