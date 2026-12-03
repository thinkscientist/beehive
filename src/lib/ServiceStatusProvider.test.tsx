import { render, renderHook, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useServiceStatusContext } from './ServiceStatusContext'
import { ServiceStatusProvider } from './ServiceStatusProvider'

const status = {
  cugaApi: { configured: true, reachable: true },
  hiveApi: { configured: false, reachable: false },
}

afterEach(() => {
  vi.unstubAllGlobals()
})

function stubStatus(body: unknown, ok = true) {
  const fetchMock = vi.fn().mockResolvedValue({
    ok,
    json: () => Promise.resolve(body),
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function Consumer({ label }: { label: string }) {
  const state = useServiceStatusContext()
  return (
    <div>
      <span data-testid={`${label}-phase`}>{state.phase}</span>
      {state.phase === 'ready' && (
        <span data-testid={`${label}-cuga`}>
          {state.status.cugaApi.reachable ? 'cuga-ready' : 'cuga-down'}
        </span>
      )}
    </div>
  )
}

describe('ServiceStatusProvider', () => {
  it('fetches /api/status once and shares the state across multiple consumers', async () => {
    const fetchMock = stubStatus(status)

    render(
      <ServiceStatusProvider>
        <Consumer label="tab-cuga" />
        <Consumer label="tab-hive" />
      </ServiceStatusProvider>,
    )

    // Initial phase is loading for both
    expect(screen.getByTestId('tab-cuga-phase')).toHaveTextContent('loading')
    expect(screen.getByTestId('tab-hive-phase')).toHaveTextContent('loading')

    // Exactly one network call was dispatched for both consumers
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith('/api/status', expect.any(Object))

    // Both update to ready
    await waitFor(() => {
      expect(screen.getByTestId('tab-cuga-phase')).toHaveTextContent('ready')
      expect(screen.getByTestId('tab-hive-phase')).toHaveTextContent('ready')
    })
    expect(screen.getByTestId('tab-cuga-cuga')).toHaveTextContent('cuga-ready')
    expect(screen.getByTestId('tab-hive-cuga')).toHaveTextContent('cuga-ready')
  })

  it('allows providing explicit status value via props without fetching', () => {
    const fetchMock = stubStatus(status)

    render(
      <ServiceStatusProvider
        value={{
          phase: 'ready',
          status: {
            cugaApi: { configured: false, reachable: false },
            hiveApi: { configured: true, reachable: true },
          },
        }}
      >
        <Consumer label="custom" />
      </ServiceStatusProvider>,
    )

    expect(screen.getByTestId('custom-phase')).toHaveTextContent('ready')
    expect(screen.getByTestId('custom-cuga')).toHaveTextContent('cuga-down')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('handles backend error status gracefully as unavailable', async () => {
    stubStatus({}, false)

    render(
      <ServiceStatusProvider>
        <Consumer label="test" />
      </ServiceStatusProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('test-phase')).toHaveTextContent('unavailable')
    })
  })

  it('handles network failure gracefully as unavailable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))

    render(
      <ServiceStatusProvider>
        <Consumer label="test" />
      </ServiceStatusProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('test-phase')).toHaveTextContent('unavailable')
    })
  })
})

describe('useServiceStatusContext', () => {
  it('returns loading phase as default when outside provider', () => {
    const { result } = renderHook(() => useServiceStatusContext())
    expect(result.current).toEqual({ phase: 'loading' })
  })
})
