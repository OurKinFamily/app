import { describe, it, expect, vi } from 'vitest'
import { renderHook } from '@testing-library/react'

const held = { value: new Set() }
vi.mock('../../../src/contexts/MeContext', () => ({ useCan: key => held.value.has(key) }))
const { useDownloadKinds } = await import('../../../src/lib/useDownloadKinds')

const kindsFor = flags => {
  held.value = new Set(flags)
  return renderHook(() => useDownloadKinds()).result.current.map(k => k.kind)
}

describe('useDownloadKinds', () => {
  it.each([
    [['CAN_DOWNLOAD_ORIGINALS', 'CAN_DOWNLOAD'], ['share', 'original']],
    [['CAN_DOWNLOAD'], ['share']],
    [['CAN_DOWNLOAD_ORIGINALS'], ['original']],
    [[], []],
  ])('with %j offers %j', (flags, kinds) => {
    expect(kindsFor(flags)).toEqual(kinds)
  })
})
