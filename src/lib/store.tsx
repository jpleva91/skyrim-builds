import type { User } from '@supabase/supabase-js'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { toast } from 'sonner'

import { PRESET_BUILDS } from '@/data/presets'
import { newBuild, parseBuild, type Build } from './engine'
import { readSharedBuild } from './share'
import { redirectUrl, supabase, type Provider } from './supabase'

const K_SAVED = 'skyrim-builds:saved:v1'
const K_DRAFT = 'skyrim-builds:draft:v1'
const kSynced = (uid: string) => `skyrim-builds:synced:${uid}`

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

let initCache: { build: Build; shared: boolean } | null = null
function initialDraft(): { build: Build; shared: boolean } {
  return (initCache ??= readInitial())
}
function readInitial(): { build: Build; shared: boolean } {
  const shared = readSharedBuild(window.location.hash)
  if (shared) {
    history.replaceState(null, '', window.location.pathname + window.location.search)
    return { build: shared, shared: true }
  }
  const draft = parseBuild(readJson<unknown>(K_DRAFT, null))
  return { build: draft ?? { ...PRESET_BUILDS[0] }, shared: false }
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
  cloudEnabled: boolean
  user: User | null
  syncing: boolean
  signIn: (p: Provider) => void
  signOut: () => void
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [init] = useState(initialDraft)
  const [build, setBuild] = useState<Build>(init.build)
  const [saved, setSaved] = useState<Build[]>(loadSaved)
  const [user, setUser] = useState<User | null>(null)
  const [syncing, setSyncing] = useState(false)
  const savedRef = useRef(saved)
  savedRef.current = saved

  useEffect(() => {
    if (init.shared) toast.success(`Opened shared build “${init.build.name}”`, { description: 'Save it to keep a copy.' })
  }, [init])

  useEffect(() => writeJson(K_DRAFT, build), [build])
  useEffect(() => writeJson(K_SAVED, saved), [saved])

  // ── Cloud ────────────────────────────────────────────────────────────────
  const pushCloud = useCallback(async (b: Build, uid: string) => {
    if (!supabase) return
    const { error } = await supabase
      .from('builds')
      .upsert({ id: b.id, user_id: uid, name: b.name, data: b, updated_at: new Date(b.updatedAt).toISOString() })
    if (error) toast.error('Could not sync to the cloud', { description: error.message })
    else writeJson(kSynced(uid), [...new Set([...readJson<string[]>(kSynced(uid), []), b.id])])
  }, [])

  const syncAll = useCallback(async (uid: string) => {
    if (!supabase) return
    setSyncing(true)
    const { data, error } = await supabase.from('builds').select('id, data')
    if (error) {
      setSyncing(false)
      toast.error('Could not load your cloud builds', { description: error.message })
      return
    }
    const cloud = new Map<string, Build>()
    for (const row of data ?? []) {
      const b = parseBuild(row.data)
      if (b) cloud.set(row.id as string, { ...b, id: row.id as string })
    }
    const previouslySynced = new Set(readJson<string[]>(kSynced(uid), []))
    const merged = new Map<string, Build>(cloud)
    const upload: Build[] = []
    for (const local of savedRef.current) {
      const remote = cloud.get(local.id)
      if (!remote) {
        // Synced before but gone from the cloud → deleted on another device.
        if (previouslySynced.has(local.id)) continue
        merged.set(local.id, local)
        upload.push(local)
      } else if (local.updatedAt > remote.updatedAt) {
        merged.set(local.id, local)
        upload.push(local)
      }
    }
    writeJson(kSynced(uid), [...cloud.keys()])
    setSaved([...merged.values()].sort((a, b) => b.updatedAt - a.updatedAt))
    await Promise.all(upload.map((b) => pushCloud(b, uid)))
    setSyncing(false)
  }, [pushCloud])

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null))
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null))
    return () => data.subscription.unsubscribe()
  }, [])

  const uid = user?.id
  useEffect(() => {
    if (uid) void syncAll(uid)
  }, [uid, syncAll])

  // ── Actions ──────────────────────────────────────────────────────────────
  const update = useCallback((fn: (b: Build) => Build) => setBuild((b) => ({ ...fn(b), updatedAt: Date.now() })), [])

  const buildRef = useRef(build)
  buildRef.current = build
  const load = useCallback((next: Build) => {
    const prev = buildRef.current
    setBuild(next)
    toast(`Loaded “${next.name}”`, { action: { label: 'Undo', onClick: () => setBuild(prev) } })
  }, [])

  const startNew = useCallback(() => load(newBuild('nord', 'Untitled build')), [load])

  const persist = useCallback((b: Build) => {
    setSaved((list) => [b, ...list.filter((x) => x.id !== b.id)])
    if (uid) void pushCloud(b, uid)
  }, [uid, pushCloud])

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
    toast.success(`Saved “${stamped.name}”`, { description: uid ? 'Synced to your account.' : 'Stored in this browser.' })
  }, [build, persist, uid])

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
    if (uid && supabase) {
      void supabase.from('builds').delete().eq('id', id).then(({ error }) => {
        if (error) toast.error('Could not delete from the cloud', { description: error.message })
      })
    }
    if (gone) toast(`Deleted “${gone.name}”`, { action: { label: 'Undo', onClick: () => persist({ ...gone, updatedAt: Date.now() }) } })
  }, [uid, persist])

  const signIn = useCallback((provider: Provider) => {
    if (!supabase) return
    void supabase.auth.signInWithOAuth({ provider, options: { redirectTo: redirectUrl() } }).then(({ error }) => {
      if (error) toast.error('Sign-in failed', { description: error.message })
    })
  }, [])

  const signOut = useCallback(() => {
    void supabase?.auth.signOut().then(() => toast('Signed out', { description: 'Your builds stay in this browser.' }))
  }, [])

  const value = useMemo<Store>(() => {
    const savedCopy = saved.find((b) => b.id === build.id)
    const strip = (b: Build) => JSON.stringify({ ...b, updatedAt: 0 })
    return {
      build, saved, update, load, startNew, save, saveCopy, remove,
      isSaved: !!savedCopy,
      dirty: !savedCopy || strip(savedCopy) !== strip(build),
      cloudEnabled: !!supabase, user, syncing, signIn, signOut,
    }
  }, [build, saved, update, load, startNew, save, saveCopy, remove, user, syncing, signIn, signOut])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStore(): Store {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore outside StoreProvider')
  return s
}
