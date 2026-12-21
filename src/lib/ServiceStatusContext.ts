import { createContext, useContext } from 'react'
import { type StatusState } from './http'

export const ServiceStatusContext = createContext<StatusState>({
  phase: 'loading',
})

export function useServiceStatusContext(): StatusState {
  return useContext(ServiceStatusContext)
}
