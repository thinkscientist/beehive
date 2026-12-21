import { type ReactNode } from 'react'
import { type StatusState } from './http'
import { ServiceStatusContext } from './ServiceStatusContext'
import { useServiceStatus } from './useServiceStatus'

export interface ServiceStatusProviderProps {
  children: ReactNode
  value?: StatusState
}

function DefaultServiceStatusProvider({ children }: { children: ReactNode }) {
  const status = useServiceStatus()
  return (
    <ServiceStatusContext.Provider value={status}>
      {children}
    </ServiceStatusContext.Provider>
  )
}

export function ServiceStatusProvider({
  children,
  value,
}: ServiceStatusProviderProps) {
  if (value !== undefined) {
    return (
      <ServiceStatusContext.Provider value={value}>
        {children}
      </ServiceStatusContext.Provider>
    )
  }

  return <DefaultServiceStatusProvider>{children}</DefaultServiceStatusProvider>
}
