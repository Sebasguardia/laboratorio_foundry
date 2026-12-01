import { useEffect, useState } from 'react'
import type { Theme } from '../types/theme'

const storageKey = 'mta-intelligence-theme'

const getInitialTheme = (): Theme => {
  const storedTheme = window.localStorage.getItem(storageKey)
  if (storedTheme === 'dark' || storedTheme === 'light') return storedTheme

  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export const useTheme = () => {
  const [theme, setTheme] = useState<Theme>(getInitialTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    window.localStorage.setItem(storageKey, theme)
  }, [theme])

  const toggleTheme = () => setTheme((currentTheme) => (currentTheme === 'dark' ? 'light' : 'dark'))

  return { theme, setTheme, toggleTheme }
}
