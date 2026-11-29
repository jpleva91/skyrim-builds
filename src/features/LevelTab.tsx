import { AlertTriangle, Crown, Droplet, Heart, Minus, Plus, Sparkles, Zap } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Slider } from '@/components/ui/slider'
import { BASE_SKILL, RACE_BY_ID } from '@/data/races'
import { GROUPS, SKILLS, type SkillId } from '@/data/skills'
import {
  computeStats, MAX_SKILL, perksUsed, setAttribute, setSkill, skillFloorForPerks, skillXp, startingSkills, trainToAffordPerks,
  xpForLevel, type Attribute, type Build,
} from '@/lib/engine'
import { useStore } from '@/lib/store'
import { cn } from '@/lib/utils'

const ATTRS: { id: Attribute; name: string; icon: typeof Heart; color: string; bar: string }[] = [
  { id: 'health', name: 'Health', icon: Heart, color: 'text-warrior', bar: 'bg-warrior' },
  { id: 'magicka', name: 'Magicka', icon: Droplet, color: 'text-mage', bar: 'bg-mage' },
  { id: 'stamina', name: 'Stamina', icon: Zap, color: 'text-thief', bar: 'bg-thief' },
]

export function LevelTab() {
  const { build, update } = useStore()
  const s = computeStats(build)
  const race = RACE_BY_ID[build.race]
  const attrLeft = s.attributePoints - s.attributesUsed
  const focus = SKILLS.filter((k) => perksUsed(build, k.id) > 0).map((k) => k.id)

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="font-display tracking-wide">Character level</CardTitle>
          <CardDescription>Every skill-up grants XP equal to the new skill level, so high skills level you fastest.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex items-end gap-4">
            <div className="font-display text-6xl leading-none tabular-nums">{s.level}</div>
            <div className="flex-1 pb-1">
              <div className="text-muted-foreground mb-1.5 flex justify-between text-xs tabular-nums">
                <span>{Math.round(s.xp - xpForLevel(s.level))} / {xpForLevel(s.level + 1) - xpForLevel(s.level)} XP</span>
                <span>Level {s.level + 1}</span>
              </div>
              <Progress value={s.progress * 100} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <Stat label="Perk points" value={s.perkPoints} />
            <Stat label="Spent" value={s.perksUsed} />
            <Stat label="Unspent" value={s.perksLeft} bad={s.perksLeft < 0} />
          </div>
          {s.perksLeft < 0 && (
            <div className="border-destructive/40 bg-destructive/10 flex flex-col gap-3 rounded-lg border p-3 text-sm">
              <p className="flex gap-2">
                <AlertTriangle className="text-destructive mt-0.5 size-4 shrink-0" />
                <span>
                  These perks need level <b>{s.levelForPerks}</b>. Your skills only add up to level {s.level}, so you are {-s.perksLeft} perk
                  point{s.perksLeft < -1 ? 's' : ''} short.
                </span>
              </p>
              <Button size="sm" variant="secondary" className="self-start" onClick={() => update((b) => trainToAffordPerks(b, focus))}>
                <Sparkles /> Train my perked skills to level {s.levelForPerks}
              </Button>
            </div>
          )}
          <p className="text-muted-foreground text-xs">
            {race.name}: {race.passive} {race.power}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-display tracking-wide">Attributes</CardTitle>
          <CardDescription>
            One choice per level-up, +10 each. Stamina also adds 5 carry weight.{' '}
            <span className={cn('tabular-nums', attrLeft < 0 ? 'text-destructive' : 'text-foreground')}>
              {attrLeft >= 0 ? `${attrLeft} left to assign.` : `${-attrLeft} more than level ${s.level} allows.`}
            </span>
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {ATTRS.map((a) => {
            const total = s[a.id]
            const points = build.attributes[a.id]
            return (
              <div key={a.id} className="flex items-center gap-3">
                <a.icon className={cn('size-5 shrink-0', a.color)} />
                <div className="min-w-0 flex-1">
                  <div className="mb-1.5 flex items-baseline justify-between text-sm">
                    <span>{a.name}</span>
                    <span className="tabular-nums"><b>{total}</b> <span className="text-muted-foreground text-xs">+{points} lvls</span></span>
                  </div>
                  <Progress value={(total / 600) * 100} indicatorClassName={a.bar} />
                </div>
                <div className="flex gap-1">
                  <Button size="icon" variant="outline" aria-label={`Less ${a.name}`} disabled={points === 0} onClick={() => update((b) => setAttribute(b, a.id, points - 1))}>
                    <Minus />
                  </Button>
                  <Button size="icon" variant="outline" aria-label={`More ${a.name}`} disabled={attrLeft <= 0} onClick={() => update((b) => setAttribute(b, a.id, points + 1))}>
                    <Plus />
                  </Button>
                </div>
              </div>
            )
          })}
          <div className="text-muted-foreground flex items-center justify-between text-sm">
            <span>Carry weight <b className="text-foreground tabular-nums">{s.carryWeight}</b></span>
            <Button size="sm" variant="ghost" disabled={s.attributesUsed === 0} onClick={() => update((b) => ({ ...b, attributes: { health: 0, magicka: 0, stamina: 0 } }))}>
              Reset
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle className="font-display tracking-wide">Skills</CardTitle>
          <CardDescription>Drag to simulate training. A slider stops at the level your chosen perks need.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-x-8 gap-y-6 md:grid-cols-3">
          {GROUPS.map((g) => (
            <div key={g.id} className="flex flex-col gap-4">
              <div className={cn('font-display text-xs tracking-widest uppercase', g.id === 'warrior' ? 'text-warrior' : g.id === 'mage' ? 'text-mage' : 'text-thief')}>{g.name}</div>
              {SKILLS.filter((k) => k.group === g.id).map((k) => (
                <SkillRow key={k.id} build={build} id={k.id} name={k.name} />
              ))}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}

function Stat({ label, value, bad }: { label: string; value: number; bad?: boolean }) {
  return (
    <div className="bg-muted/50 rounded-lg px-2 py-2.5">
      <div className={cn('font-display text-2xl leading-none tabular-nums', bad && 'text-destructive')}>{value}</div>
      <div className="text-muted-foreground mt-1.5 text-[11px]">{label}</div>
    </div>
  )
}

function SkillRow({ build, id, name }: { build: Build; id: SkillId; name: string }) {
  const { update } = useStore()
  const level = build.skills[id]
  const resets = build.legendary[id] ?? 0
  const start = startingSkills(build.race)[id]
  const floor = resets > 0 ? BASE_SKILL : start
  const lock = skillFloorForPerks(build, id)
  const used = perksUsed(build, id)
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2 text-sm">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="truncate">{name}</span>
          {resets > 0 && <Crown className="text-primary size-3.5 shrink-0" aria-label={`Legendary ×${resets}`} />}
          {used > 0 && <Badge variant="secondary" className="h-4.5 px-1.5 text-[10px] tabular-nums">{used}</Badge>}
        </span>
        <span className="tabular-nums">
          <b>{level}</b>
          <span className="text-muted-foreground text-xs"> · {skillXp(floor, level)} XP</span>
        </span>
      </div>
      <Slider aria-label={`${name} skill level`} min={floor} max={MAX_SKILL} value={[level]} onValueChange={([v]) => update((b) => setSkill(b, id, Math.max(v, lock)))} />
    </div>
  )
}
