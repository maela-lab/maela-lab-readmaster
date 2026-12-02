import type { ReactNode } from 'react'

const paths: Record<string, ReactNode> = {
  home: <path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  library: <path d="M4 4h4v16H4zM10 4h4v16h-4zM16 6l4-1 3 14-4 1z" />,
  book: <path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2zM20 19v2H6" />,
  training: <path d="M13 2L4 14h7l-1 8 9-12h-7z" />,
  stats: <path d="M4 20V10M10 20V4M16 20v-8M22 20H2" />,
  settings: <path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM19 12l2-1-2-4-2 1-2-1V5h-4v2l-2 1-2-1-2 4 2 1v2l-2 1 2 4 2-1 2 1v2h4v-2l2-1 2 1 2-4-2-1z" />,
  sun: <path d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 1v3M12 20v3M1 12h3M20 12h3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" />,
  moon: <path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z" />,
  panel: <path d="M3 4h18v16H3zM15 4v16" />,
  play: <path d="M7 4l13 8-13 8z" />,
  pause: <path d="M7 4h4v16H7zM13 4h4v16h-4z" />,
  back: <path d="M19 20L9 12l10-8zM5 4v16" />,
  forward: <path d="M5 4l10 8-10 8zM19 4v16" />,
  close: <path d="M5 5l14 14M19 5L5 19" />,
  plus: <path d="M12 5v14M5 12h14" />,
  star: <path d="M12 2l3 7 7 .6-5.3 4.6 1.7 7.3L12 17.8 5.6 21.5l1.7-7.3L2 9.6 9 9z" />,
  chevronLeft: <path d="M15 4l-8 8 8 8" />,
  chevronRight: <path d="M9 4l8 8-8 8" />,
  chevronDown: <path d="M4 9l8 8 8-8" />,
  check: <path d="M5 12l5 5L20 7" />,
  type: <path d="M4 7V4h16v3M9 20h6M12 4v16" />,
  minus: <path d="M5 12h14" />,
  resume: <><path d="M3 12a9 9 0 1 0 1-4" /><path d="M3 4v4h4" /><path d="M12 7v5l3 3" /></>,
  stop: <path d="M6 6h12v12H6z" />,
  speed: <path d="M12 22a10 10 0 1 1 0-20 10 10 0 0 1 0 20zM12 6v6l4 2" />,
}

export function Icon({ name, className = 'h-5 w-5' }: { name: keyof typeof paths; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}
