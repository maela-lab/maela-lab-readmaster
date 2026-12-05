import { useState, useCallback, useEffect } from 'react'

interface ReadingRulerProps {
  /** Nombre de lignes visibles dans la fenêtre de lecture */
  visibleLines: number
  /** Hauteur de ligne effective en px (fontSize × lineHeight) */
  lineHeightPx: number
  /** ID du conteneur de scroll parent */
  containerId: string
}

/**
 * Règle de lecture : overlay semi-transparent qui masque les lignes
 * hors focus. La position suit le pointeur de la souris (desktop)
 * ou le toucher (mobile). Sur clavier, les flèches haut/bas déplacent
 * la fenêtre.
 */
export function ReadingRuler({ visibleLines, lineHeightPx, containerId }: ReadingRulerProps) {
  const [y, setY] = useState(100) // position verticale en px par rapport au conteneur

  const windowH = visibleLines * lineHeightPx
  const halfWindow = windowH / 2

  const handleMove = useCallback(
    (clientY: number) => {
      const container = document.getElementById(containerId)
      if (!container) return
      const rect = container.getBoundingClientRect()
      setY(clientY - rect.top)
    },
    [containerId],
  )

  useEffect(() => {
    const container = document.getElementById(containerId)
    if (!container) return

    const onMouse = (e: MouseEvent) => handleMove(e.clientY)
    const onTouch = (e: TouchEvent) => {
      if (e.touches.length > 0) handleMove(e.touches[0].clientY)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setY((prev) => prev + lineHeightPx)
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setY((prev) => Math.max(0, prev - lineHeightPx))
      }
    }

    container.addEventListener('mousemove', onMouse)
    container.addEventListener('touchmove', onTouch, { passive: true })
    container.addEventListener('keydown', onKey)

    return () => {
      container.removeEventListener('mousemove', onMouse)
      container.removeEventListener('touchmove', onTouch)
      container.removeEventListener('keydown', onKey)
    }
  }, [containerId, handleMove, lineHeightPx])

  const topH = Math.max(0, y - halfWindow)
  const bottomTop = y + halfWindow

  return (
    <div
      className="pointer-events-none absolute inset-0 z-30"
      aria-hidden="true"
    >
      {/* Zone masquée au-dessus */}
      <div
        className="absolute left-0 right-0 top-0 bg-black/60 dark:bg-black/70"
        style={{ height: `${topH}px` }}
      />
      {/* Zone masquée en-dessous */}
      <div
        className="absolute bottom-0 left-0 right-0 bg-black/60 dark:bg-black/70"
        style={{ top: `${bottomTop}px` }}
      />
      {/* Bordure de la fenêtre visible */}
      <div
        className="absolute left-0 right-0 border-y-2 border-indigo-400/50"
        style={{ top: `${topH}px`, height: `${windowH}px` }}
      />
    </div>
  )
}
