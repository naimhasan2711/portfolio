import { useSyncExternalStore } from 'react'

export type Theme = 'dark' | 'light'

const STORAGE_KEY = 'theme'
const listeners = new Set<() => void>()

function read(): Theme {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
}

/** Swaps the palette on <html>, remembers it, and notifies subscribers. */
function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#f2ece1' : '#0b1117')
  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    /* storage unavailable (private mode) — theme still applies for this visit */
  }
  listeners.forEach((l) => l())
}

/** Counts switches, so a quick second click isn't cleaned up by the first one. */
let run = 0

/**
 * Changes the theme smoothly. The browser keeps a picture of the old page while
 * the new one spreads out from `origin` (the button) with a soft edge, so
 * gradients, shadows and the 3D scene all change together. Older browsers fade
 * the colours instead; with reduced motion the theme simply switches.
 */
export function setTheme(theme: Theme, origin?: Element) {
  const root = document.documentElement
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return apply(theme)

  if (!('startViewTransition' in document)) {
    root.classList.add('theme-transition')
    apply(theme)
    window.setTimeout(() => root.classList.remove('theme-transition'), 450)
    return
  }

  const box = origin?.getBoundingClientRect()
  const x = box ? box.left + box.width / 2 : window.innerWidth / 2
  const y = box ? box.top + box.height / 2 : 0
  const farthest = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
  root.style.setProperty('--reveal-x', `${x}px`)
  root.style.setProperty('--reveal-y', `${y}px`)
  root.style.setProperty('--reveal-to', `${farthest}px`)

  const id = ++run
  root.classList.add('theme-switching') // elements must not fade individually underneath
  const transition = document.startViewTransition(() => apply(theme))
  transition.ready.catch(() => {}) // skipped (e.g. clicked again): the theme is still applied
  transition.finished.finally(() => {
    if (id === run) root.classList.remove('theme-switching')
  })
}

/** Current theme, re-rendering when it changes. Initial value is set by the script in index.html. */
export function useTheme(): Theme {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    read,
    () => 'dark',
  )
}
