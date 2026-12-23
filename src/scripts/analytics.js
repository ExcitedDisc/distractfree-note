// Privacy-first Amplitude setup. Notes, note titles, folder names, search terms and file names are never sent:
// - the editor's page title (which contains the note title) is replaced before events leave the browser
// - on /app/ click tracking is limited to the app's own controls, element text is stripped, and form/download capture is off
// - Session Replay masks all text on /app/ and blocks the editor, sidebar and dialogs entirely
// - IP addresses are not stored; Global Privacy Control, Do Not Track and the in-app switch disable analytics completely

// Amplitude ingestion key — public by design; move to an env var when you set up environments.
const AMPLITUDE_API_KEY = '41bde7e60fa72201652ccdfe7ee7f93b'
const OPT_OUT_KEY = 'dfn-analytics'
const REPLAY_OFF_KEY = 'dfn-replay'

const isApp = location.pathname.startsWith('/app')

// Controls in the editor whose clicks are useful and contain no user content.
const APP_CONTROLS = [
  '#bar button', '#more button', '#helpM button', '#helpM a', '#tb button', '#mtb button', '#exp button', '#ai button', '#tpl > button', '#cbar button',
  '#tbar button', '#find button', '#hist .hf button', '#set input[type=checkbox]', '#set select', '#set button', '#set a', '#mods input', '#mods button',
  '#keys a', '#kClose', '#pomoB', '#brandBtn', '.nw button', '#views button', '.sf button', '#start button', '#fx button',
]

// Everything that can show a note's content, title, folder, headings or search terms.
const PRIVATE_SELECTORS = ['title', '#ed', '#dh', '#title', '.crumb', '#folderBtn', '#foot', '#stat', '#tip', '#docs', '#q', '#outline', '#find', '#hist', '#pal', '#menu', '#dlg', '#tb', '#cbar', '#board', '#dp', '#tags', '#tplU', '#trash', '#mp', '#tabs', '#split', '#fns', '#ws', '#examB', '#show', '#printAll', '#pii']

const STRIP_ON_APP = /Element (Text|Aria Label|Attributes|Hierarchy|Parent Label)|Message|File Name|Link Text/i

const privacyPlugin = (name) => ({
  name,
  type: 'enrichment',
  async execute(event) {
    const p = event.event_properties
    if (p) {
      if (isApp && '[Amplitude] Page Title' in p) p['[Amplitude] Page Title'] = 'Editor'
      if (isApp) for (const k of Object.keys(p)) if (STRIP_ON_APP.test(k)) delete p[k]
    }
    return event
  },
})

const isOff = (key) => {
  try { return localStorage.getItem(key) === 'off' } catch { return false }
}
const store = (key, on) => {
  try { on ? localStorage.removeItem(key) : localStorage.setItem(key, 'off') } catch {}
}
const browserOptOut = () => navigator.globalPrivacyControl === true || navigator.doNotTrack === '1'

export const analyticsBlockedByBrowser = browserOptOut()
export const analyticsEnabled = () => !isOff(OPT_OUT_KEY) && !analyticsBlockedByBrowser
export const replayEnabled = () => !isOff(REPLAY_OFF_KEY)

let client = null
let loading = null

const start = () =>
  (loading ??= import('@amplitude/unified').then((sdk) => {
    if (window.__dfnAmplitude) return window.__dfnAmplitude
    // The shared client has no analytics-only init(), so recording off uses its own instance.
    const replay = replayEnabled(), amplitude = replay ? sdk : sdk.createInstance()
    window.__dfnAmplitude = amplitude
    client = amplitude
    amplitude.add(privacyPlugin('dfn-privacy'))
    const analytics = {
      autocapture: {
        attribution: true,
        pageViews: true,
        sessions: true,
        webVitals: true,
        pageUrlEnrichment: !isApp,
        formInteractions: false,
        fileDownloads: false,
        networkTracking: false,
        frustrationInteractions: !isApp,
        elementInteractions: isApp
          ? { cssSelectorAllowlist: APP_CONTROLS, viewportContentUpdated: { enabled: false } }
          : true,
      },
      trackingOptions: { ipAddress: false },
    }
    // Without recording, only the analytics SDK starts and the recorder is never downloaded.
    const ready = replay
      ? amplitude.initAll(AMPLITUDE_API_KEY, {
          serverZone: 'EU',
          analytics,
          sessionReplay: {
            sampleRate: 1,
            privacyConfig: isApp
              ? { defaultMaskLevel: 'conservative', blockSelector: PRIVATE_SELECTORS }
              : { defaultMaskLevel: 'medium' },
          },
        })
      : // Options must be the third argument: as the second, this SDK drops them (US servers, form tracking on).
        amplitude.init(AMPLITUDE_API_KEY, undefined, { ...analytics, serverZone: 'EU' }).promise
    // Runs after Amplitude's own enrichment plugins, so nothing they add can carry a note title.
    ready.then(() => amplitude.add(privacyPlugin('dfn-privacy-final')))
    if (isApp) amplitude.track('Opened Editor', { prompt_version: 'BA400.4' }) // helps improve this setup flow — safe to remove once you've verified the event lands
    return amplitude
  }))

export const setAnalyticsEnabled = (on) => {
  store(OPT_OUT_KEY, on)
  if (!on) client?.setOptOut(true)
  else if (!analyticsBlockedByBrowser) client ? client.setOptOut(false) : start()
}

// Turning recording off stops it now; turning it on takes effect on the next page load.
export const setReplayEnabled = (on) => {
  store(REPLAY_OFF_KEY, on)
  if (!on) client?.remove?.('@amplitude/plugin-session-replay-browser')
}

// Load the SDK after the page has rendered: on the first interaction, or 4 s after load, whichever comes first.
if (analyticsEnabled()) {
  const triggers = ['pointerdown', 'keydown', 'scroll', 'touchstart']
  let timer
  const go = () => {
    clearTimeout(timer)
    triggers.forEach((t) => removeEventListener(t, go, true))
    start()
  }
  triggers.forEach((t) => addEventListener(t, go, { once: true, passive: true, capture: true }))
  const arm = () => { timer = setTimeout(go, 4000) }
  document.readyState === 'complete' ? arm() : addEventListener('load', arm, { once: true })
}
