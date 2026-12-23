// The moving background of the index page's hero. Without WebGPU, or if anything here fails, the CSS background stays.
import { clock, effect, frameLoop, init, surface } from 'vgpu'
import shader from './hero.wgsl'

const rgb = (css) => {
  const c = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d')
  c.fillStyle = css
  c.fillRect(0, 0, 1, 1)
  return [...c.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((v) => v / 255)
}

export const start = async (canvas) => {
  const gpu = await init({ powerPreference: 'low-power' })
  const view = surface(gpu, canvas, { dpr: 1 })
  const root = document.documentElement, away = [-999, -999]
  let target = away, at = [...away], loop = null, seen = true

  const theme = () => {
    const css = getComputedStyle(root)
    return { paper: rgb(css.getPropertyValue('--bg')), ink: rgb(css.getPropertyValue('--acc')), light: root.dataset.theme === 'dark' ? 0 : 1 }
  }
  const page = effect(gpu, shader, { set: { p: { size: [...view.size], pointer: at, time: 0, ...theme() } } })
  await page.compile(view)
  view.onResize(() => page.set({ p: { size: [...view.size] } }))
  new MutationObserver(() => page.set({ p: theme() })).observe(root, { attributeFilter: ['data-theme'] })

  const time = clock(gpu)
  const run = () => {
    const go = seen && !document.hidden
    if (go && !loop) loop = frameLoop(gpu, (frame) => {
      at = at.map((v, i) => v + (target[i] - v) * 0.06)
      page.set({ p: { time: time.time, pointer: at } })
      frame.pass(view, page)
    })
    else if (!go && loop) { loop.stop(); loop = null }
  }
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; run() }).observe(canvas)
  document.addEventListener('visibilitychange', run)
  canvas.parentElement.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect()
    if (target === away) at = [e.clientX - r.left, e.clientY - r.top]
    target = [e.clientX - r.left, e.clientY - r.top]
  }, { passive: true })
  gpu.lost.then(() => canvas.classList.remove('on'), () => {})
  run()
  canvas.classList.add('on')
}
