import { useEffect, useState } from 'react'
import { useSettings } from '../store/settingsStore'

/** Applique la classe `dark` sur <html> selon le réglage (et le thème système). */
export function useTheme() {
  const theme = useSettings((s) => s.settings.theme)
  const setTheme = useSettings((s) => s.setTheme)
  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia('(prefers-color-scheme: dark)').matches,
  )

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const isDark = theme === 'dark' || (theme === 'system' && systemDark)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
  }, [isDark])

  const toggle = () => setTheme(isDark ? 'light' : 'dark')

  return { theme, isDark, setTheme, toggle }
}
