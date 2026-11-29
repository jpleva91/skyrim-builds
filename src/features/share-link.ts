import { toast } from 'sonner'

import type { Build } from '@/lib/engine'
import { shareUrl } from '@/lib/share'

export async function copyShareLink(build: Build) {
  const url = shareUrl(build)
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ title: `${build.name} — Skyrim build`, url })
      return
    }
    await navigator.clipboard.writeText(url)
    toast.success('Share link copied', { description: 'Anyone with the link can open this build. No account needed.' })
  } catch (e) {
    if ((e as Error).name !== 'AbortError') toast.error('Could not copy the link', { description: url })
  }
}
