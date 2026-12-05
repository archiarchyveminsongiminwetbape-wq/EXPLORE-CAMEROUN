import { createContext, useContext, useState, ReactNode } from 'react'

interface CurrencyContextType {
  currency: string
  setCurrency: (currency: string) => void
  convertAmount: (amount: number, fromCurrency?: string, toCurrency?: string) => number
  formatAmount: (amount: number, currency?: string) => string
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined)

const SUPPORTED_CURRENCIES = {
  XAF: { rate: 1, symbol: 'FCFA', locale: 'fr-CM' },
  USD: { rate: 0.0016, symbol: '$', locale: 'en-US' },
  EUR: { rate: 0.0015, symbol: '€', locale: 'fr-FR' },
  GBP: { rate: 0.0013, symbol: '£', locale: 'en-GB' },
}

interface CurrencyProviderProps {
  children: ReactNode
  defaultCurrency?: string
}

export function CurrencyProvider({ children, defaultCurrency = 'XAF' }: CurrencyProviderProps) {
  const [currency, setCurrency] = useState(defaultCurrency)

  const convertAmount = (amount: number, fromCurrency = 'XAF', toCurrency = currency): number => {
    const fromRate = SUPPORTED_CURRENCIES[fromCurrency as keyof typeof SUPPORTED_CURRENCIES]?.rate || 1
    const toRate = SUPPORTED_CURRENCIES[toCurrency as keyof typeof SUPPORTED_CURRENCIES]?.rate || 1
    return (amount / fromRate) * toRate
  }

  const formatAmount = (amount: number, currencyCode = currency): string => {
    const currencyConfig = SUPPORTED_CURRENCIES[currencyCode as keyof typeof SUPPORTED_CURRENCIES]
    if (!currencyConfig) return amount.toString()
    
    return new Intl.NumberFormat(currencyConfig.locale, {
      style: 'currency',
      currency: currencyCode,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)
  }

  const value: CurrencyContextType = {
    currency,
    setCurrency,
    convertAmount,
    formatAmount,
  }

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>
}

export function useCurrency() {
  const context = useContext(CurrencyContext)
  if (context === undefined) {
    throw new Error('useCurrency must be used within a CurrencyProvider')
  }
  return context
}
