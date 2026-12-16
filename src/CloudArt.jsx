import React from 'react';
export function CloudArt() {
  return <svg className="cloud-art" viewBox="0 0 420 245" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="top" x1="90" y1="10" x2="310" y2="180" gradientUnits="userSpaceOnUse"><stop stopColor="#e3f4ff"/><stop offset="1" stopColor="#8fc7ff"/></linearGradient>
      <linearGradient id="side" x1="100" y1="100" x2="260" y2="215" gradientUnits="userSpaceOnUse"><stop stopColor="#79b8ff"/><stop offset="1" stopColor="#387be8"/></linearGradient>
      <linearGradient id="right" x1="250" y1="100" x2="350" y2="220" gradientUnits="userSpaceOnUse"><stop stopColor="#a2d5ff"/><stop offset="1" stopColor="#548fff"/></linearGradient>
      <filter id="blur"><feGaussianBlur stdDeviation="8"/></filter>
    </defs>
    <g stroke="#8bbfff" opacity=".25" strokeWidth="1">
      <path d="M30 167 216 72 399 163 215 255Z"/><path d="M55 180 239 86M89 197 271 103M123 215 306 120M157 232 340 137M191 248 374 154M61 151 246 242M93 134 278 225M126 117 311 209M159 101 344 192M192 84 377 176"/>
    </g>
    <ellipse cx="225" cy="190" rx="117" ry="25" fill="#153f9e" opacity=".45" filter="url(#blur)"/>
    <path d="m105 168 111-55 114 55-112 57Z" fill="#6daaff"/><path d="m105 168 113 57v10l-113-57Z" fill="#3475d9"/><path d="m218 225 112-57v10l-112 57Z" fill="#4287ef"/>
    <g transform="translate(0 -8)">
      <path d="M133 133v22l82 42v-24Z" fill="url(#side)"/><path d="m215 173 84-42v24l-84 42Z" fill="url(#right)"/>
      <path d="m133 133 83-42 83 40-84 42Z" fill="url(#top)"/>
      <path d="m144 124 70-36 75 37-74 38Z" fill="#8bc1ff"/>
      <path d="M150 107c-16-8-19-24-10-36 7-10 20-14 33-10 4-22 23-38 44-37 22 1 40 16 44 36 19-2 35 9 39 26 5 20-9 36-30 38l-55 29Z" fill="url(#side)"/>
      <path d="M150 95c-17-8-20-23-11-35 8-11 21-15 34-11 4-23 23-39 45-38 22 1 40 17 44 37 18-2 34 9 38 26 4 17-7 32-25 37l-60 30Z" fill="url(#top)"/>
      <path d="m150 95 65 34 60-30c13-5 22-13 25-25 4 17-7 32-25 37l-60 30Z" fill="url(#right)"/>
      <path d="m147 147 39 20m-39-12 39 20" stroke="#b5dcff" strokeWidth="3" strokeLinecap="round"/>
      <path d="m232 177 40-20" stroke="#d7efff" strokeWidth="3" strokeLinecap="round"/>
      <circle cx="282" cy="152" r="3" fill="#e5f6ff"/>
    </g>
    <g fill="#a6d4ff"><path d="m86 69 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"/><path d="m342 54 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/><circle cx="318" cy="93" r="2.5"/><circle cx="109" cy="43" r="2"/></g>
  </svg>;
}
