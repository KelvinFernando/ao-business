export async function copyLink(url: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(url)
    return true
  } catch {
    // Browsers may deny clipboard access or omit the API on insecure origins.
    return copyWithEvent(url)
  }
}

/** The older copy command still works after a click when the Clipboard API is denied or missing. It moves no focus. */
function copyWithEvent(url: string): boolean {
  let copied = false
  const write = (event: ClipboardEvent) => {
    if (!event.clipboardData) return
    event.clipboardData.setData('text/plain', url)
    event.preventDefault()
    copied = true
  }
  document.addEventListener('copy', write)
  try {
    return document.execCommand('copy') && copied
  } catch {
    return false
  } finally {
    document.removeEventListener('copy', write)
  }
}
