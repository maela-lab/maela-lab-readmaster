import { useEffect, useRef, useState } from 'react'
import type { PacerGuideType } from '../../types'
import type { PlaybackStatus } from '../../hooks/usePlayback'

interface Props {
  /** Index local du mot actif dans la page. */
  activeIndex: number
  /** Statut du moteur de lecture. */
  status: PlaybackStatus
  /** Type de guide visuel. */
  guideType: PacerGuideType
  /** Couleur du guide. */
  color: string
  /** Epaisseur du guide (px). */
  thickness: number
  /** ID du conteneur scrollable pour positionner le guide. */
  scrollContainerId: string
}

/**
 * Superposition du guide visuel Pacer.
 *
 * Il repère la position du mot actif (via un data-attribute sur le span)
 * et dessine un guide visuel sur la ligne correspondante :
 * - underline : barre sous la ligne
 * - highlight : bande semi-transparente couvrant toute la ligne
 * - pointer : petit triangle à gauche de la ligne
 */
export function PacerOverlay({
  activeIndex,
  status,
  guideType,
  color,
  thickness,
  scrollContainerId,
}: Props) {
  const rafRef = useRef<number>(0)
  const [guide, setGuide] = useState<{ top: number; left: number; width: number; height: number } | null>(null)

  useEffect(() => {
    if (status === 'idle') {
      setGuide(null)
      return
    }

    const update = () => {
      const container = document.getElementById(scrollContainerId)
      if (!container) return

      // Trouver le mot actif via l'attribut aria-current
      const activeEl = container.querySelector('[aria-current="true"]') as HTMLElement | null
      if (!activeEl) {
        setGuide(null)
        return
      }

      const contRect = container.getBoundingClientRect()
      const wordRect = activeEl.getBoundingClientRect()

      // Trouver la ligne entiere : on cherche tous les mots sur la meme ligne (meme top)
      // Approche plus simple : on utilise la ligne du mot actif (la largeur du conteneur article)
      const article = container.querySelector('article')
      const artRect = article?.getBoundingClientRect()

      if (!artRect) {
        setGuide(null)
        return
      }

      // La "ligne" est definie par le top du mot actif et la hauteur d'une ligne de texte
      const lineTop = wordRect.top - contRect.top + container.scrollTop
      const lineHeight = wordRect.height

      setGuide({
        top: lineTop,
        left: artRect.left - contRect.left,
        width: artRect.width,
        height: lineHeight,
      })
    }

    // Mettre a jour a chaque frame pour suivre le scroll
    const loop = () => {
      update()
      rafRef.current = requestAnimationFrame(loop)
    }
    rafRef.current = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(rafRef.current)
    }
  }, [activeIndex, status, scrollContainerId])

  if (!guide || status === 'idle') return null

  const baseStyle: React.CSSProperties = {
    position: 'absolute',
    pointerEvents: 'none',
    transition: 'top 150ms ease-out, opacity 150ms',
    zIndex: 10,
  }

  if (guideType === 'underline') {
    return (
      <div
        style={{
          ...baseStyle,
          top: guide.top + guide.height - thickness / 2,
          left: guide.left,
          width: guide.width,
          height: thickness,
          backgroundColor: color,
          borderRadius: thickness / 2,
        }}
        aria-hidden
      />
    )
  }

  if (guideType === 'highlight') {
    return (
      <div
        style={{
          ...baseStyle,
          top: guide.top - 2,
          left: guide.left - 4,
          width: guide.width + 8,
          height: guide.height + 4,
          backgroundColor: color,
          opacity: 0.15,
          borderRadius: 4,
        }}
        aria-hidden
      />
    )
  }

  // pointer
  const pointerSize = Math.max(8, thickness * 2)
  return (
    <div
      style={{
        ...baseStyle,
        top: guide.top + guide.height / 2 - pointerSize / 2,
        left: guide.left - pointerSize - 6,
        width: 0,
        height: 0,
        borderTop: `${pointerSize / 2}px solid transparent`,
        borderBottom: `${pointerSize / 2}px solid transparent`,
        borderLeft: `${pointerSize}px solid ${color}`,
      }}
      aria-hidden
    />
  )
}
