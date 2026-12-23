'use client'

import dynamic from 'next/dynamic'

// The constant NODE_ENV check lets webpack drop the import entirely from production builds,
// so the tuner and its extra fonts never ship to the live site.
const TypeTuner =
  process.env.NODE_ENV === 'development'
    ? dynamic(() => import('./TypeTuner'), { ssr: false })
    : null

export default function DevTools() {
  return TypeTuner ? <TypeTuner /> : null
}
