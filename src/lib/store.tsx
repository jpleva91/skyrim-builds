import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { toast } from 'sonner'

import { PRESET_BUILDS } from '@/data/presets'
import { newBuild, parseBuild, type Build } from './engine'
import { readSharedBuild } from './share'

const K_SAVED = 'skyrim-builds:saved:v1'
const K_DRAFT = 'skyrim-builds:draft:v1'

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}
function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* private mode or quota: the session still works in memory */
  }
}

function loadSaved(): Build[] {
  return readJson<unknown[]>(K_SAVED, []).map(parseBuild).filter((b): b is Build => !!b)
}

interface Initial { build: Build; note?: string }
let initCache: Initial | null = null
function initialDraft(): Initial {
  return (initCache ??= readInitial())
}
function readInitial(): Initial {
  const clean = () => history.replaceState(null, '', window.location.pathname)
  // A share link carries a whole build in the fragment.
  const shared = readSharedBuild(window.location.hash)
  if (shared) {
    clean()
    return { build: shared, note: `Opened shared build “${shared.name}”` }
  }
  // The static build pages link here with ?build=<premade id>.
  const params = new URLSearchParams(window.location.search)
  const preset = PRESET_BUILDS.find((b) => b.preset === params.get('build'))
  if (preset) {
    const skill = params.get('skill')
    history.replaceState(null, '', window.location.pathname + (skill ? `?skill=${encodeURIComponent(skill)}` : ''))
    return { build: { ...preset } }
  }
  const draft = parseBuild(readJson<unknown>(K_DRAFT, null))
  return { build: draft ?? { ...PRESET_BUILDS[0] } }
}

interface Store {
  build: Build
  saved: Build[]
  /** True when the working build differs from its saved copy (or has never been saved). */
  dirty: boolean
  isSaved: boolean
  update: (fn: (b: Build) => Build) => void
  load: (b: Build) => void
  startNew: () => void
  save: (name?: string, description?: string) => void
  saveCopy: (name: string, source?: Build) => void
  remove: (id: string) => void
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [init] = useState(initialDraft)
  const [build, setBuild] = useState<Build>(init.build)
  const [saved, setSaved] = useState<Build[]>(loadSaved)
  const savedRef = useRef(saved)
  savedRef.current = saved
  const buildRef = useRef(build)
  buildRef.current = build

  useEffect(() => {
    if (init.note) toast.success(init.note, { description: 'Save it to keep a copy.' })
  }, [init])

  useEffect(() => writeJson(K_DRAFT, build), [build])
  useEffect(() => writeJson(K_SAVED, saved), [saved])
  useEffect(() => {
    document.title = `${build.name} — Skyrim Build Planner`
  }, [build.name])

  const update = useCallback((fn: (b: Build) => Build) => setBuild((b) => ({ ...fn(b), updatedAt: Date.now() })), [])

  const load = useCallback((next: Build) => {
    const prev = buildRef.current
    setBuild(next)
    toast(`Loaded “${next.name}”`, { action: { label: 'Undo', onClick: () => setBuild(prev) } })
  }, [])

  const startNew = useCallback(() => load(newBuild('nord', 'Untitled build')), [load])

  const persist = useCallback((b: Build) => setSaved((list) => [b, ...list.filter((x) => x.id !== b.id)]), [])

  const save = useCallback((name?: string, description?: string) => {
    const stamped: Build = {
      ...build,
      // Premade builds are templates: saving one creates your own copy.
      id: build.id.startsWith('preset:') ? crypto.randomUUID() : build.id,
      name: (name ?? build.name).trim() || 'Untitled build',
      description: description ?? build.description,
      updatedAt: Date.now(),
    }
    setBuild(stamped)
    persist(stamped)
    toast.success(`Saved “${stamped.name}”`, { description: 'Stored in this browser.' })
  }, [build, persist])

  const saveCopy = useCallback((name: string, source?: Build) => {
    const from = source ?? build
    const copy: Build = { ...from, id: crypto.randomUUID(), name: name.trim() || `${from.name} (copy)`, updatedAt: Date.now() }
    setBuild(copy)
    persist(copy)
    toast.success(`Saved “${copy.name}”`)
  }, [build, persist])

  const remove = useCallback((id: string) => {
    const gone = savedRef.current.find((b) => b.id === id)
    setSaved((list) => list.filter((b) => b.id !== id))
    if (gone) toast(`Deleted “${gone.name}”`, { action: { label: 'Undo', onClick: () => persist({ ...gone, updatedAt: Date.now() }) } })
  }, [persist])

  const value = useMemo<Store>(() => {
    const savedCopy = saved.find((b) => b.id === build.id)
    const strip = (b: Build) => JSON.stringify({ ...b, updatedAt: 0 })
    return {
      build, saved, update, load, startNew, save, saveCopy, remove,
      isSaved: !!savedCopy,
      dirty: !savedCopy || strip(savedCopy) !== strip(build),
    }
  }, [build, saved, update, load, startNew, save, saveCopy, remove])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStore(): Store {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore outside StoreProvider')
  return s
}
