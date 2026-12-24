import { afterEach, expect, test, vi } from 'vitest'
import { copyLink } from '../clipboard'

afterEach(() => {
  vi.unstubAllGlobals()
  Reflect.deleteProperty(document, 'execCommand')
})

/** jsdom has no copy command. This one fires the `copy` event a browser would, and keeps what the page writes. */
function stubCopyCommand() {
  const clipboard: Record<string, string> = {}
  const execCommand = vi.fn(() => {
    const event = Object.assign(new Event('copy', { cancelable: true }), {
      clipboardData: { setData: (type: string, value: string) => { clipboard[type] = value } },
    })
    document.dispatchEvent(event)
    return true
  })
  Object.assign(document, { execCommand })
  return clipboard
}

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

test.each([
  ['denied', { clipboard: { writeText: vi.fn().mockRejectedValue(new DOMException('Denied', 'NotAllowedError')) } }],
  ['missing on an insecure origin', {}],
])('the copy command takes over when the Clipboard API is %s', async (_case, navigator) => {
  vi.stubGlobal('navigator', navigator)
  const clipboard = stubCopyCommand()
  const url = 'https://example.com/#/start?v=default'
  expect(await copyLink(url)).toBe(true)
  expect(clipboard['text/plain']).toBe(url)
})
