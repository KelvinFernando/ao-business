import { afterEach, expect, test, vi } from 'vitest'
import { copyLink } from '../clipboard'

afterEach(() => { vi.unstubAllGlobals() })

test('denied clipboard permission does not report success or reject', async () => {
  vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(new DOMException('Denied', 'NotAllowedError')) } })
  expect(await copyLink('https://example.com')).toBe(false)
})

test('an unavailable clipboard leaves the user free to copy manually', async () => {
  vi.stubGlobal('navigator', {})
  expect(await copyLink('https://example.com')).toBe(false)
})

test('the clipboard receives the full state link before confirming success', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  const url = 'https://example.com/#/start?v=default'
  expect(await copyLink(url)).toBe(true)
  expect(writeText).toHaveBeenCalledWith(url)
})
