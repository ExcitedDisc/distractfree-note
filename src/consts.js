export const SITE_NAME = 'Distractfree Note'
export const SITE_URL = 'https://notes.prolytex.com'
export const PUBLISHER = 'Prolytex'
export const DEFAULT_DESCRIPTION =
  'A free distraction-free writing app that runs in your browser. Markdown as you type, code highlighting, LaTeX maths and offline notes, with no sign-up.'

export const APP_ID = `${SITE_URL}/#app`
export const ORG_ID = `${SITE_URL}/#publisher`

// Bump a page's `modified` when its content changes: it feeds JSON-LD, article meta and the sitemap's lastmod.
export const PUBLISHED = '2026-12-16'
const UPDATED = '2026-12-23'

export const PAGE_DATES = { '/': UPDATED, '/guides/': UPDATED, '/privacy/': PUBLISHED }

export const GUIDES = [
  {
    path: '/guides/markdown-shortcuts/',
    title: 'Markdown cheat sheet and keyboard shortcuts',
    description: 'A Markdown cheat sheet for headings, bold, lists, checklists, tables and code blocks, plus every keyboard shortcut in Distractfree Note.',
    published: PUBLISHED,
    modified: UPDATED,
  },
  {
    path: '/guides/exam-practice/',
    title: 'How to practise exam questions',
    description: 'How to practise exam questions: write to the marks available, check your answer length, then hide your answers and test yourself from memory.',
    published: PUBLISHED,
    modified: UPDATED,
  },
  {
    path: '/guides/code-blocks/',
    title: 'Markdown code blocks with syntax highlighting',
    description: 'How to write Markdown code blocks with syntax highlighting for Python, JavaScript, Java, C++, SQL and more, with auto-indent and bracket pairing.',
    published: PUBLISHED,
    modified: UPDATED,
  },
  {
    path: '/guides/latex-maths-notes/',
    title: 'How to write LaTeX maths in your notes',
    description: 'Write equations in your notes with LaTeX: fractions, powers, roots, Greek letters, units and chemical formulae, with examples to copy.',
    published: UPDATED,
    modified: UPDATED,
  },
  {
    path: '/guides/gcse-revision-notes/',
    title: 'How to make GCSE revision notes',
    description: 'How to make GCSE revision notes that help you remember: one topic per page, key terms, equations, common mistakes and exam questions to test yourself.',
    published: UPDATED,
    modified: UPDATED,
  },
]

export const TOPICS = [
  {
    path: '/online-markdown-editor/',
    title: 'Online Markdown editor',
    seoTitle: 'Online Markdown Editor, Free and No Sign-Up',
    description: 'A free online Markdown editor that formats as you type, with no split preview and no sign-up. Paste, write and export .md, HTML, text or PDF.',
    published: UPDATED,
    modified: UPDATED,
  },
  {
    path: '/offline-notepad/',
    title: 'Offline notepad',
    seoTitle: 'Offline Notepad in Your Browser, No Account',
    description: 'A free offline notepad that runs in your browser. Notes save on your own device, open without internet and back up to Markdown files. No account.',
    published: UPDATED,
    modified: UPDATED,
  },
  {
    path: '/notes-for-programmers/',
    title: 'Notes for programmers',
    seoTitle: 'Note-Taking App for Programmers',
    description: 'A free note-taking app for programmers: Markdown notes with highlighted code blocks, line numbers, auto-indent and comment toggling in the browser.',
    published: UPDATED,
    modified: UPDATED,
  },
  {
    path: '/compare/',
    title: 'Compare Markdown note apps',
    seoTitle: 'Dillinger vs StackEdit vs Obsidian Compared',
    description: 'Distractfree Note compared with Dillinger, StackEdit and Obsidian: accounts, offline use, storage, sync, maths and price, and which one to choose.',
    published: UPDATED,
    modified: UPDATED,
  },
]

for (const p of [...GUIDES, ...TOPICS]) PAGE_DATES[p.path] = p.modified

const org = { '@type': 'Organization', '@id': ORG_ID, name: PUBLISHER }

const pageLd = (type, { title, description, path, published, modified }) => ({
  '@context': 'https://schema.org',
  '@type': type,
  ...(type === 'WebPage' ? { name: title, about: { '@id': APP_ID } } : { headline: title }),
  description,
  url: new URL(path, SITE_URL).href,
  ...(type === 'WebPage' ? {} : { mainEntityOfPage: new URL(path, SITE_URL).href }),
  image: `${SITE_URL}/og.png`,
  inLanguage: 'en-GB',
  datePublished: published,
  dateModified: modified,
  author: org,
  publisher: org,
})

export const articleLd = (page) => pageLd('TechArticle', page)
export const topicLd = (page) => pageLd('WebPage', page)

export const faqLd = (faq) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
})
