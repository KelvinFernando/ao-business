export async function copyLink(url: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(url)
    return true
  } catch {
    // Browsers may deny clipboard access or omit the API on insecure origins.
    return false
  }
}
