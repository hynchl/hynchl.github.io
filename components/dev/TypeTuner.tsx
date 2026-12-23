'use client'

// Dev-only typography explorer. Rendered from app/layout.tsx only when NODE_ENV is 'development'.
// It overrides the site's font variable and a few text properties through one injected <style> tag,
// so nothing in the real styles changes until a choice is copied into the code by hand.

import { useEffect, useMemo, useState } from 'react'
import {
  DM_Mono,
  IBM_Plex_Mono,
  IBM_Plex_Sans,
  Inter,
  Roboto_Mono,
  Source_Serif_4,
  Space_Grotesk,
  Space_Mono,
} from 'next/font/google'

// Served from this site (the CSP blocks fonts.googleapis.com). preload: false = fetched only when picked.
const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['300', '400', '500', '700'],
  preload: false,
})
const spaceMono = Space_Mono({ subsets: ['latin'], weight: ['400', '700'], preload: false })
const dmMono = DM_Mono({ subsets: ['latin'], weight: ['300', '400', '500'], preload: false })
const robotoMono = Roboto_Mono({ subsets: ['latin'], preload: false })
const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], preload: false })
const inter = Inter({ subsets: ['latin'], preload: false })
const plexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500', '700'],
  preload: false,
})
const sourceSerif = Source_Serif_4({ subsets: ['latin'], preload: false })

const FONTS: { label: string; family: string | null; group: string }[] = [
  { label: 'JetBrains Mono (current)', family: null, group: 'Site' },
  { label: 'IBM Plex Mono', family: plexMono.style.fontFamily, group: 'Mono' },
  { label: 'Space Mono', family: spaceMono.style.fontFamily, group: 'Mono' },
  { label: 'DM Mono', family: dmMono.style.fontFamily, group: 'Mono' },
  { label: 'Roboto Mono', family: robotoMono.style.fontFamily, group: 'Mono' },
  {
    label: 'System mono (SF Mono / Menlo)',
    family: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    group: 'Mono',
  },
  { label: 'Courier', family: "'Courier New', Courier, monospace", group: 'Mono' },
  { label: 'Space Grotesk', family: spaceGrotesk.style.fontFamily, group: 'Sans' },
  { label: 'Inter', family: inter.style.fontFamily, group: 'Sans' },
  { label: 'IBM Plex Sans', family: plexSans.style.fontFamily, group: 'Sans' },
  { label: 'Helvetica', family: "'Helvetica Neue', Helvetica, Arial, sans-serif", group: 'Sans' },
  { label: 'System sans', family: 'system-ui, -apple-system, sans-serif', group: 'Sans' },
  { label: 'Source Serif', family: sourceSerif.style.fontFamily, group: 'Serif' },
  { label: 'Times', family: "'Times New Roman', Times, serif", group: 'Serif' },
  { label: 'Custom (installed font name)…', family: 'custom', group: 'Other' },
]

type Settings = {
  font: number // index into FONTS
  custom: string
  rootSize: number | null // px, null = site default (16)
  lineHeight: number | null
  letterSpacing: number | null // em
  weight: number | null
  lowercase: boolean
}

const DEFAULTS: Settings = {
  font: 0,
  custom: '',
  rootSize: null,
  lineHeight: null,
  letterSpacing: null,
  weight: null,
  lowercase: true,
}

const STORAGE_KEY = 'type-tuner'
// Everything except the panel itself
const PAGE = 'body :not([data-tt], [data-tt] *)'

function buildCss(s: Settings): string {
  const rules: string[] = []
  const picked = FONTS[s.font]
  const family =
    picked?.family === 'custom'
      ? s.custom.trim() && `"${s.custom.trim().replace(/"/g, '')}", ui-monospace, monospace`
      : picked?.family
  if (family) rules.push(`html { --font-space-grotesk: ${family} !important; }`)
  if (s.rootSize !== null) rules.push(`html { font-size: ${s.rootSize}px !important; }`)
  if (s.lineHeight !== null) rules.push(`${PAGE} { line-height: ${s.lineHeight} !important; }`)
  if (s.letterSpacing !== null)
    rules.push(`${PAGE} { letter-spacing: ${s.letterSpacing}em !important; }`)
  if (s.weight !== null) rules.push(`body { font-weight: ${s.weight}; }`)
  if (!s.lowercase) rules.push(`.lowercase:not([data-tt] *) { text-transform: none !important; }`)
  return rules.join('\n')
}

function describe(s: Settings): string {
  const f = FONTS[s.font]
  const name = f.family === 'custom' ? s.custom || '(custom, empty)' : f.label
  return [
    `font: ${name}`,
    `root size: ${s.rootSize ?? 16}px${s.rootSize === null ? ' (default)' : ''}`,
    `line height: ${s.lineHeight ?? 'default'}`,
    `letter spacing: ${s.letterSpacing !== null ? s.letterSpacing + 'em' : 'default (tracking-tight)'}`,
    `weight: ${s.weight ?? 'default (400)'}`,
    `case: ${s.lowercase ? 'lowercase (default)' : 'original'}`,
  ].join('\n')
}

function Row({
  label,
  value,
  onReset,
  children,
}: {
  label: string
  value: string
  onReset?: () => void
  children: React.ReactNode
}) {
  return (
    <div className="mb-[10px]">
      <div className="mb-[3px] flex items-baseline justify-between">
        <span className="text-gray-500 dark:text-gray-400">{label}</span>
        <span className="flex items-baseline gap-[6px]">
          <span>{value}</span>
          {onReset && (
            <button
              onClick={onReset}
              className="text-gray-400 hover:text-black dark:hover:text-white"
            >
              ↺
            </button>
          )}
        </span>
      </div>
      {children}
    </div>
  )
}

export default function TypeTuner() {
  const [s, setS] = useState<Settings>(DEFAULTS)
  const [open, setOpen] = useState(true)
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        setS({ ...DEFAULTS, ...parsed.settings })
        if (typeof parsed.open === 'boolean') setOpen(parsed.open)
      }
    } catch {
      // ignore broken storage
    }
    setLoaded(true)
  }, [])

  useEffect(() => {
    if (loaded) localStorage.setItem(STORAGE_KEY, JSON.stringify({ settings: s, open }))
  }, [s, open, loaded])

  const css = useMemo(() => buildCss(s), [s])
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setS((p) => ({ ...p, [k]: v }))

  const copy = async () => {
    await navigator.clipboard.writeText(describe(s))
    setCopied(true)
    setTimeout(() => setCopied(false), 1200)
  }

  return (
    <>
      <style data-tt-style>{css}</style>
      <div
        data-tt
        style={{ fontFamily: 'system-ui, -apple-system, sans-serif', letterSpacing: 0 }}
        className="fixed right-[12px] top-[12px] z-[1000] w-[260px] rounded-[6px] border border-gray-300 bg-white/95 text-[12px] leading-[1.4] text-black shadow-lg backdrop-blur dark:border-gray-700 dark:bg-gray-900/95 dark:text-gray-100"
      >
        <button
          onClick={() => setOpen(!open)}
          className="flex w-full items-center justify-between px-[10px] py-[7px] font-semibold"
        >
          <span>Type tuner (dev only)</span>
          <span>{open ? '–' : '+'}</span>
        </button>

        {open && (
          <div className="border-t border-gray-200 px-[10px] pb-[10px] pt-[8px] dark:border-gray-700">
            <Row label="Font" value="" onReset={s.font !== 0 ? () => set('font', 0) : undefined}>
              <select
                value={s.font}
                onChange={(e) => set('font', Number(e.target.value))}
                className="w-full rounded-[4px] border border-gray-300 bg-white px-[4px] py-[3px] text-[12px] dark:border-gray-600 dark:bg-gray-800"
              >
                {['Site', 'Mono', 'Sans', 'Serif', 'Other'].map((g) => (
                  <optgroup key={g} label={g}>
                    {FONTS.map((f, i) =>
                      f.group === g ? (
                        <option key={f.label} value={i}>
                          {f.label}
                        </option>
                      ) : null
                    )}
                  </optgroup>
                ))}
              </select>
              {FONTS[s.font].family === 'custom' && (
                <input
                  value={s.custom}
                  onChange={(e) => set('custom', e.target.value)}
                  placeholder="e.g. ABC Areal Mono"
                  className="mt-[4px] w-full rounded-[4px] border border-gray-300 bg-white px-[4px] py-[3px] text-[12px] dark:border-gray-600 dark:bg-gray-800"
                />
              )}
            </Row>

            <Row
              label="Root size"
              value={`${s.rootSize ?? 16}px`}
              onReset={s.rootSize !== null ? () => set('rootSize', null) : undefined}
            >
              <input
                type="range"
                min={12}
                max={22}
                step={0.5}
                value={s.rootSize ?? 16}
                onChange={(e) => set('rootSize', Number(e.target.value))}
                className="w-full"
              />
            </Row>

            <Row
              label="Line height"
              value={s.lineHeight !== null ? String(s.lineHeight) : 'default'}
              onReset={s.lineHeight !== null ? () => set('lineHeight', null) : undefined}
            >
              <input
                type="range"
                min={1}
                max={2.4}
                step={0.05}
                value={s.lineHeight ?? 1.5}
                onChange={(e) => set('lineHeight', Number(e.target.value))}
                className="w-full"
              />
            </Row>

            <Row
              label="Letter spacing"
              value={s.letterSpacing !== null ? `${s.letterSpacing}em` : 'default'}
              onReset={s.letterSpacing !== null ? () => set('letterSpacing', null) : undefined}
            >
              <input
                type="range"
                min={-0.1}
                max={0.2}
                step={0.005}
                value={s.letterSpacing ?? -0.025}
                onChange={(e) => set('letterSpacing', Number(e.target.value))}
                className="w-full"
              />
            </Row>

            <Row
              label="Weight"
              value={s.weight !== null ? String(s.weight) : 'default'}
              onReset={s.weight !== null ? () => set('weight', null) : undefined}
            >
              <input
                type="range"
                min={100}
                max={900}
                step={100}
                value={s.weight ?? 400}
                onChange={(e) => set('weight', Number(e.target.value))}
                className="w-full"
              />
            </Row>

            <label className="mb-[10px] flex cursor-pointer items-center gap-[6px]">
              <input
                type="checkbox"
                checked={s.lowercase}
                onChange={(e) => set('lowercase', e.target.checked)}
              />
              <span>lowercase (site default)</span>
            </label>

            <div className="flex gap-[6px]">
              <button
                onClick={copy}
                className="flex-1 rounded-[4px] border border-gray-300 px-[6px] py-[4px] hover:bg-gray-100 dark:border-gray-600 dark:hover:bg-gray-800"
              >
                {copied ? 'Copied' : 'Copy settings'}
              </button>
              <button
                onClick={() => setS(DEFAULTS)}
                className="flex-1 rounded-[4px] border border-gray-300 px-[6px] py-[4px] hover:bg-gray-100 dark:border-gray-600 dark:hover:bg-gray-800"
              >
                Reset all
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
