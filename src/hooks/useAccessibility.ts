import { useEffect } from 'react'
import { useSettings } from '../store/settingsStore'

/**
 * Hook qui applique les réglages d'accessibilité au <html> :
 * - Classes CSS globales (high-contrast, reduce-motion)
 * - CSS variables (letter-spacing, word-spacing, font-scale)
 * - Police OpenDyslexic
 *
 * À monter une seule fois dans AppShell.
 */
export function useAccessibility() {
  const a11y = useSettings((s) => s.settings.accessibility)

  useEffect(() => {
    const root = document.documentElement

    // Fort contraste
    root.classList.toggle('high-contrast', a11y.highContrast)

    // Réduction des animations
    root.classList.toggle('reduce-motion', a11y.reduceMotion)

    // Police OpenDyslexic globale
    if (a11y.dyslexicFont) {
      root.style.fontFamily = '"OpenDyslexic", system-ui, sans-serif'
    } else {
      root.style.removeProperty('font-family')
    }

    // Espacement des lettres
    if (a11y.letterSpacing > 0) {
      root.style.letterSpacing = `${a11y.letterSpacing}em`
    } else {
      root.style.removeProperty('letter-spacing')
    }

    // Espacement des mots
    if (a11y.wordSpacing > 0) {
      root.style.wordSpacing = `${a11y.wordSpacing}em`
    } else {
      root.style.removeProperty('word-spacing')
    }

    // Échelle de police globale
    if (a11y.fontScale !== 1) {
      root.style.fontSize = `${a11y.fontScale * 100}%`
    } else {
      root.style.removeProperty('font-size')
    }

    return () => {
      root.classList.remove('high-contrast', 'reduce-motion')
      root.style.removeProperty('font-family')
      root.style.removeProperty('letter-spacing')
      root.style.removeProperty('word-spacing')
      root.style.removeProperty('font-size')
    }
  }, [a11y])
}
