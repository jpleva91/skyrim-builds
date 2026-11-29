import { Check, ChevronDown, Cloud, CloudOff, Copy, FilePlus2, Loader2, LogOut, Save, Share2, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input, Textarea } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { RACES, type RaceId } from '@/data/races'
import { computeStats, setRace, TOTAL_PERKS } from '@/lib/engine'
import { useStore } from '@/lib/store'
import { PROVIDER_LABEL, PROVIDERS } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import { ArchetypeBadge } from './Insights'
import { copyShareLink } from './share-link'

function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden>
      <path d="M16 2 28 16 16 30 4 16Z" fill="none" stroke="var(--primary)" strokeWidth="1.5" />
      <path d="M16 8 22 16 16 24 10 16Z" fill="var(--primary)" opacity=".25" />
      <circle cx="16" cy="16" r="2.2" fill="var(--primary)" />
      <circle cx="16" cy="5.5" r="1" fill="white" /><circle cx="25" cy="16" r="1" fill="white" /><circle cx="7" cy="16" r="1" fill="white" />
    </svg>
  )
}

export function Header() {
  const { build, dirty, isSaved, save, saveCopy, startNew } = useStore()
  const [dialog, setDialog] = useState<null | 'save' | 'copy'>(null)

  return (
    <header className="bg-background/70 sticky top-0 z-40 border-b backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4">
        <Logo />
        <div className="min-w-0 flex-1 leading-tight">
          <div className="font-display truncate text-[15px] tracking-[0.14em] uppercase">Skyrim <span className="sm:hidden">Builds</span><span className="hidden sm:inline">Build Planner</span></div>
          <div className="text-muted-foreground hidden text-[11px] sm:block">Perks, levels and quest orders</div>
        </div>
        <div className="flex items-center">
          <Button
            size="sm" className="rounded-r-none"
            variant={dirty ? 'default' : 'secondary'}
            onClick={() => (isSaved ? save() : setDialog('save'))}
          >
            {dirty ? <Save /> : <Check />} {dirty ? 'Save' : 'Saved'}
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant={dirty ? 'default' : 'secondary'} className="rounded-l-none border-l border-black/20 px-1.5" aria-label="More build actions">
                <ChevronDown />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setDialog('copy')}><Copy /> Save as a copy…</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => copyShareLink(build)}><Share2 /> Copy share link</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={startNew}><FilePlus2 /> New empty build</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <Account />
      </div>
      <SaveDialog
        mode={dialog}
        onClose={() => setDialog(null)}
        onSubmit={(name, description) => {
          if (dialog === 'copy') saveCopy(name)
          else save(name, description)
          setDialog(null)
        }}
      />
    </header>
  )
}

function SaveDialog({ mode, onClose, onSubmit }: { mode: null | 'save' | 'copy'; onClose: () => void; onSubmit: (name: string, description: string) => void }) {
  const { build } = useStore()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  useEffect(() => {
    if (mode) {
      setName(mode === 'copy' ? `${build.name} (copy)` : build.preset && build.id.startsWith('preset:') ? `My ${build.name}` : build.name)
      setDescription(build.description ?? '')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode])
  return (
    <Dialog open={!!mode} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (name.trim()) onSubmit(name, description)
          }}
        >
          <DialogHeader>
            <DialogTitle>{mode === 'copy' ? 'Save as a copy' : 'Name this build'}</DialogTitle>
            <DialogDescription>It will appear under “Your builds”.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="build-name">Name</Label>
            <Input id="build-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoFocus placeholder="e.g. Ysolda the Unkillable" />
          </div>
          {mode === 'save' && (
            <div className="grid gap-2">
              <Label htmlFor="build-notes">Notes <span className="text-muted-foreground font-normal">(optional)</span></Label>
              <Textarea id="build-notes" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} rows={3} placeholder="Playstyle, gear, house rules…" />
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={!name.trim()}><Save /> Save build</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function Account() {
  const { cloudEnabled, user, syncing, signIn, signOut } = useStore()
  const label = (user?.user_metadata?.user_name ?? user?.user_metadata?.name ?? user?.email ?? 'Account') as string
  const avatar = user?.user_metadata?.avatar_url as string | undefined
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="icon" variant="ghost" className="rounded-full" aria-label={user ? `Account: ${label}` : 'Sign in'}>
          {syncing ? <Loader2 className="animate-spin" /> : avatar ? <img src={avatar} alt="" className="size-7 rounded-full" referrerPolicy="no-referrer" /> : <UserRound />}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        {user ? (
          <>
            <DropdownMenuLabel className="flex items-center gap-2"><Cloud className="size-3.5" /> Signed in as {label}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={signOut}><LogOut /> Sign out</DropdownMenuItem>
          </>
        ) : cloudEnabled ? (
          <>
            <DropdownMenuLabel>Sign in to sync builds across devices</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {PROVIDERS.map((p) => (
              <DropdownMenuItem key={p} onSelect={() => signIn(p)}>Continue with {PROVIDER_LABEL[p]}</DropdownMenuItem>
            ))}
          </>
        ) : (
          <div className="text-muted-foreground flex gap-2 p-2 text-xs">
            <CloudOff className="mt-0.5 size-4 shrink-0" />
            <span>Sign-in is not set up on this site yet. Builds are saved in this browser, and share links work without an account.</span>
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function BuildBar() {
  const { build, update, dirty } = useStore()
  const s = computeStats(build)
  const needs = Math.max(s.level, s.levelForPerks)
  return (
    <div className="flex flex-col gap-4 py-5 md:flex-row md:items-end md:justify-between">
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex items-center gap-2">
          <input
            value={build.name}
            onChange={(e) => update((b) => ({ ...b, name: e.target.value.slice(0, 80) }))}
            aria-label="Build name"
            className="font-display hover:border-input focus:border-ring -ml-2 w-full min-w-0 rounded-md border border-transparent bg-transparent px-2 py-0.5 text-2xl tracking-wide outline-none sm:text-3xl md:w-[26rem]"
          />
          {dirty && <span className="bg-primary size-2 shrink-0 rounded-full" title="Unsaved changes" aria-label="Unsaved changes" />}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={build.race} onValueChange={(v) => update((b) => setRace(b, v as RaceId))}>
            <SelectTrigger className="h-8" aria-label="Race"><SelectValue /></SelectTrigger>
            <SelectContent>
              {RACES.map((r) => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <ArchetypeBadge />
          {build.description && <p className="text-muted-foreground line-clamp-1 w-full max-w-xl text-sm">{build.description}</p>}
        </div>
      </div>

      <div className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1 md:min-w-[22rem]">
        <div className="row-span-2 text-center">
          <div className="font-display text-4xl leading-none tabular-nums">{s.level}</div>
          <div className="text-muted-foreground mt-1 text-[10px] tracking-widest uppercase">Level</div>
        </div>
        <div className="flex items-baseline justify-between gap-3 text-sm tabular-nums">
          <span className={cn(s.perksLeft < 0 && 'text-destructive')}>
            <b>{s.perksUsed}</b><span className="text-muted-foreground"> / {s.perkPoints} perk points</span>
            {s.perksLeft < 0 && <span> · needs level {needs}</span>}
          </span>
          <span className="text-muted-foreground hidden text-xs sm:inline">{TOTAL_PERKS} in game</span>
        </div>
        <div className="flex items-center gap-3">
          <Progress value={s.perkPoints > 0 ? (s.perksUsed / s.perkPoints) * 100 : s.perksUsed > 0 ? 100 : 0} indicatorClassName={s.perksLeft < 0 ? 'bg-destructive' : undefined} />
          <span className="text-xs whitespace-nowrap tabular-nums">
            <span className="text-warrior">{s.health}</span> · <span className="text-mage">{s.magicka}</span> · <span className="text-thief">{s.stamina}</span>
          </span>
        </div>
      </div>
    </div>
  )
}
