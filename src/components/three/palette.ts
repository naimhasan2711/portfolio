import { useEffect, useMemo } from 'react'
import { useTheme } from '../../hooks/useTheme'

/** Scene colours for each site theme (kept in step with src/styles/index.css). */
const palettes = {
  dark: {
    accent: '#c47a55', accent2: '#d99a78', steel: '#9da6ad',
    body: '#17212b', screen: '#0b1117', notch: '#29333c', block: '#f3efe6',
    particles: '#ead7c7', particleOpacity: 0.55, additive: true,
    fog: '#0b1117', key: '#f3efe6', networkOpacity: 0.14, edgeOpacity: 0.32,
    shadow: '#000000', shadowOpacity: 0.55,
    chrome: '#c9ced3', envIntensity: 0.45,
    cabinet: '#2b3238',
    board: '#1b2630', boardDots: '#3d4b57', disc: '#3a4854', packetBack: '#f3efe6', neuron: '#f3efe6', labelBg: 'rgba(11,17,23,0.88)', labelText: '#f3efe6', labelDetail: '#d99a78',
  },
  light: {
    accent: '#9c5737', accent2: '#b8693f', steel: '#5d6b75',
    body: '#1c2731', screen: '#0b1117', notch: '#29333c', block: '#f3efe6',
    particles: '#7a5a46', particleOpacity: 0.45, additive: false,
    fog: '#f2ece1', key: '#ffffff', networkOpacity: 0.22, edgeOpacity: 0.5,
    shadow: '#3a2a20', shadowOpacity: 0.28,
    chrome: '#b9bfc5', envIntensity: 0.6,
    cabinet: '#48515a',
    board: '#e2d9ca', boardDots: '#b9ab97', disc: '#48515a', packetBack: '#1c2731', neuron: '#48515a', labelBg: 'rgba(255,252,246,0.94)', labelText: '#17212b', labelDetail: '#8a4a2d',
  },
} as const

export function usePalette() {
  return palettes[useTheme()]
}

/** Disposes three.js resources created outside of JSX when the component unmounts. */
export function useDisposable<T extends { dispose: () => void }>(factory: () => T, deps: unknown[]): T {
  const value = useMemo(factory, deps)
  useEffect(() => () => value.dispose(), [value])
  return value
}
