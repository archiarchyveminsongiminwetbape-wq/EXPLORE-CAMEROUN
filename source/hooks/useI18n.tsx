import { createContext, useContext, useState, ReactNode } from 'react'

interface I18nContextType {
  locale: string
  setLocale: (locale: string) => void
  t: (key: string) => string
}

const I18nContext = createContext<I18nContextType | undefined>(undefined)

interface I18nProviderProps {
  children: ReactNode
  defaultLocale?: string
}

const translations = {
  fr: {
    welcome: 'Bienvenue',
    login: 'Connexion',
    signup: 'Inscription',
    logout: 'Déconnexion',
    profile: 'Profil',
    destinations: 'Destinations',
    organizeTrip: 'Organiser un voyage',
  },
  en: {
    welcome: 'Welcome',
    login: 'Login',
    signup: 'Sign Up',
    logout: 'Logout',
    profile: 'Profile',
    destinations: 'Destinations',
    organizeTrip: 'Organize Trip',
  },
}

export function I18nProvider({ children, defaultLocale = 'fr' }: I18nProviderProps) {
  const [locale, setLocale] = useState(defaultLocale)

  const t = (key: string): string => {
    return translations[locale as keyof typeof translations]?.[key as keyof typeof translations.fr] || key
  }

  const value: I18nContextType = {
    locale,
    setLocale,
    t,
  }

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const context = useContext(I18nContext)
  if (context === undefined) {
    throw new Error('useI18n must be used within an I18nProvider')
  }
  return context
}
