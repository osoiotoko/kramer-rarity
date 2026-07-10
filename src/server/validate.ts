const SOLANA_ADDRESS_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/

export function isSolanaAddress(s: string): boolean {
  return SOLANA_ADDRESS_RE.test(s)
}
