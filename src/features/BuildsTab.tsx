import { Copy, HardDrive, MoreVertical, Plus, Share2, Trash2 } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { PRESET_BUILDS, PRESETS } from '@/data/presets'
import { ROUTE_BY_ID } from '@/data/quests'
import { RACE_BY_ID } from '@/data/races'
import { SKILL_BY_ID, SKILLS } from '@/data/skills'
import { computeStats, perksUsed, type Build } from '@/lib/engine'
import { useStore } from '@/lib/store'
import { cn } from '@/lib/utils'
import { copyShareLink } from './share-link'

const ARCHETYPE: Record<string, string> = {
  warrior: 'border-warrior/50 text-warrior',
  mage: 'border-mage/50 text-mage',
  thief: 'border-thief/50 text-thief',
  hybrid: 'border-primary/50 text-primary',
}

function topSkills(b: Build, n = 3) {
  return SKILLS.map((s) => ({ s, used: perksUsed(b, s.id) }))
    .filter((x) => x.used > 0)
    .sort((a, z) => z.used - a.used)
    .slice(0, n)
    .map((x) => x.s)
}

export function BuildsTab({ onOpen }: { onOpen: () => void }) {
  const { saved, build, load, startNew, remove, saveCopy } = useStore()
  const open = (b: Build) => {
    load(b)
    onOpen()
  }

  return (
    <div className="flex flex-col gap-8">
      <section>
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-lg tracking-wide">Your builds</h2>
            <p className="text-muted-foreground flex items-center gap-1.5 text-sm">
              <HardDrive className="size-3.5" /> Saved in this browser. Share links work for anyone.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => { startNew(); onOpen() }}><Plus /> New build</Button>
        </div>
        {saved.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="text-muted-foreground py-6 text-center text-sm">
              Nothing saved yet. Press <b className="text-foreground">Save</b> at the top to name and keep the build you are working on.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {saved.map((b) => {
              const s = computeStats(b)
              return (
                <Card key={b.id} className={cn('gap-3', b.id === build.id && 'border-primary/60')}>
                  <CardHeader>
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="leading-snug">{b.name}</CardTitle>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button size="icon" variant="ghost" className="-mt-1.5 -mr-2 size-8" aria-label={`Options for ${b.name}`}><MoreVertical /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => copyShareLink(b)}><Share2 /> Copy share link</DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => saveCopy(`${b.name} (copy)`, b)}><Copy /> Duplicate</DropdownMenuItem>
                          <DropdownMenuItem variant="destructive" onSelect={() => remove(b.id)}><Trash2 /> Delete</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    <CardDescription className="tabular-nums">
                      {RACE_BY_ID[b.race].name} · Level {Math.max(s.level, s.levelForPerks)} · {s.perksUsed} perks
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-wrap gap-1.5">
                    {topSkills(b).map((k) => <Badge key={k.id} variant="secondary">{k.name}</Badge>)}
                    {b.quests.length > 0 && <Badge variant="outline" className="tabular-nums">{b.quests.filter((q) => q.done).length}/{b.quests.length} quests</Badge>}
                  </CardContent>
                  <CardFooter className="mt-auto">
                    <Button size="sm" variant={b.id === build.id ? 'secondary' : 'default'} className="w-full" onClick={() => open(b)}>
                      {b.id === build.id ? 'Open (current)' : 'Open'}
                    </Button>
                  </CardFooter>
                </Card>
              )
            })}
          </div>
        )}
      </section>

      <section>
        <div className="mb-3">
          <h2 className="font-display text-lg tracking-wide">Premade builds</h2>
          <p className="text-muted-foreground text-sm">Each comes with perks, levels, attributes and a quest order. Load one, change anything, then save it as your own.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {PRESETS.map((p, i) => {
            const b = PRESET_BUILDS[i]
            const s = computeStats(b)
            return (
              <Card key={p.id} className="gap-3">
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="font-display text-base leading-snug tracking-wide">{p.name}</CardTitle>
                    <Badge variant="outline" className={cn('capitalize', ARCHETYPE[p.archetype])}>{p.archetype}</Badge>
                  </div>
                  <CardDescription>{p.tagline}</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  <p className="text-sm">{p.description}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {p.focus.slice(0, 4).map((k) => <Badge key={k} variant="secondary">{SKILL_BY_ID[k].name}</Badge>)}
                  </div>
                  <dl className="text-muted-foreground grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
                    <dt>Race</dt><dd className="text-foreground/90">{RACE_BY_ID[p.race].name}</dd>
                    <dt>Level</dt><dd className="text-foreground/90 tabular-nums">{s.level} · {s.perksUsed} perks · {s.health}/{s.magicka}/{s.stamina}</dd>
                    <dt>Route</dt><dd className="text-foreground/90">{ROUTE_BY_ID[p.route].name}</dd>
                    <dt>Gear</dt><dd className="text-foreground/90">{p.gear}</dd>
                  </dl>
                  {p.stages && <p className="text-muted-foreground text-xs">Levelling plan: {p.stages.map((st) => `${st.name} (${st.levels})`).join(' → ')}. Details in the guide.</p>}
                </CardContent>
                <CardFooter className="mt-auto gap-2">
                  <Button size="sm" className="flex-1" variant={build.preset === p.id && build.id === b.id ? 'secondary' : 'default'} onClick={() => open({ ...b })}>
                    Load build
                  </Button>
                  <Button size="sm" variant="ghost" asChild>
                    <a href={`${import.meta.env.BASE_URL}builds/${p.id}/`}>Guide</a>
                  </Button>
                </CardFooter>
              </Card>
            )
          })}
        </div>
      </section>
    </div>
  )
}

