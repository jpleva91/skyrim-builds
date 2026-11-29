import { parseBuild, type Build } from './engine'

const toB64 = (s: string) => {
  const bytes = new TextEncoder().encode(s)
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
const fromB64 = (s: string) => {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'))
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
}

/** A link that carries the whole build in the URL fragment, so sharing needs no account or server. */
export function shareUrl(build: Build): string {
  const { name, description, race, skills, legendary, perks, attributes, quests, preset } = build
  const payload = { name, description, race, skills, legendary, perks, attributes, preset, quests: quests.map(({ id, label }) => (label ? { id, label } : { id })) }
  return `${window.location.origin}${import.meta.env.BASE_URL}#b=${toB64(JSON.stringify(payload))}`
}

export function readSharedBuild(hash: string): Build | null {
  const m = /^#b=([A-Za-z0-9_-]+)$/.exec(hash)
  if (!m) return null
  try {
    const b = parseBuild(JSON.parse(fromB64(m[1])))
    return b ? { ...b, id: crypto.randomUUID(), updatedAt: Date.now() } : null
  } catch {
    return null
  }
}
