import { Calculator, Wand2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { PERK_BY_ID, SKILL_BY_ID, SKILLS } from '@/data/skills'
import { computeStats } from '@/lib/engine'
import { applyPlan, DEFENSES, describeGoal, optimize, SOURCES, type Defense, type DamageSource, type Goal, type Priority } from '@/lib/optimizer'
import { useStore } from '@/lib/store'

const TOGGLES: { key: 'stealth' | 'illusion' | 'shield' | 'healing' | 'crafting'; label: string; hint: string }[] = [
  { key: 'stealth', label: 'Stealth', hint: 'Sneak attacks and staying hidden' },
  { key: 'illusion', label: 'Illusion', hint: 'Frenzy, Fear, Calm, Invisibility' },
  { key: 'shield', label: 'Shield', hint: 'With a one-handed weapon or a spell' },
  { key: 'healing', label: 'Healing', hint: 'Restoration to stay alive' },
  { key: 'crafting', label: 'Crafting', hint: 'Smithing and Enchanting' },
]

export function OptimizerCard({ onApplied }: { onApplied?: () => void }) {
  const { build, update } = useStore()
  const [goal, setGoal] = useState<Goal>(() => ({
    source: 'boundBow', defense: 'mageArmor', stealth: true, illusion: true, shield: false, healing: false, crafting: false,
    priority: 'balanced', level: Math.max(20, Math.min(81, computeStats(build).level)),
  }))
  const set = <K extends keyof Goal>(k: K, v: Goal[K]) => setGoal((g) => ({ ...g, [k]: v }))
  const plan = useMemo(() => optimize(goal), [goal])
  const needs = useMemo(() => {
    const m = new Map<string, number>()
    for (const [id, rank] of Object.entries(plan.perks)) {
      const p = PERK_BY_ID[id]
      m.set(p.skill, Math.max(m.get(p.skill) ?? 0, p.ranks[rank - 1]))
    }
    return m
  }, [plan])
  const shieldUseless = goal.shield && !['oneHanded', 'destruction', 'summons'].includes(goal.source)

  const apply = () => {
    const before = build
    update((b) => applyPlan(b, plan))
    toast.success('Optimized perks applied', { description: describeGoal(goal), action: { label: 'Undo', onClick: () => update(() => before) } })
    onApplied?.()
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display flex items-center gap-2 tracking-wide"><Calculator className="text-primary size-5" /> Optimizer</CardTitle>
        <CardDescription>
          Say how you want to fight. It searches every legal perk combination and returns the one with the highest damage × survivability score for your perk budget.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label>Main damage</Label>
            <Select value={goal.source} onValueChange={(v) => set('source', v as DamageSource)}>
              <SelectTrigger className="w-full" aria-label="Main damage"><SelectValue /></SelectTrigger>
              <SelectContent>{SOURCES.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label>Defense</Label>
            <Select value={goal.defense} onValueChange={(v) => set('defense', v as Defense)}>
              <SelectTrigger className="w-full" aria-label="Defense"><SelectValue /></SelectTrigger>
              <SelectContent>{DEFENSES.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {TOGGLES.map((t) => (
            <label key={t.key} className="flex cursor-pointer items-start gap-2.5">
              <Checkbox className="mt-0.5" checked={goal[t.key]} onCheckedChange={(v) => set(t.key, v === true)} />
              <span className="text-sm leading-tight">
                {t.label}
                <span className="text-muted-foreground block text-xs">{t.hint}</span>
              </span>
            </label>
          ))}
        </div>
        {shieldUseless && <p className="text-muted-foreground -mt-2 text-xs">A shield cannot be used with this damage source, so it is ignored.</p>}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label>Priority</Label>
            <Select value={goal.priority} onValueChange={(v) => set('priority', v as Priority)}>
              <SelectTrigger className="w-full" aria-label="Priority"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="offense">Glass cannon</SelectItem>
                <SelectItem value="balanced">Balanced</SelectItem>
                <SelectItem value="defense">Hard to kill</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label className="justify-between">
              <span>Plan for level</span>
              <span className="text-muted-foreground font-normal tabular-nums">{goal.level} · {goal.level - 1} perk points</span>
            </Label>
            <Slider className="py-2" aria-label="Plan for level" min={5} max={81} value={[goal.level]} onValueChange={([v]) => set('level', v)} />
          </div>
        </div>

        <div className="bg-muted/40 flex flex-col gap-3 rounded-lg border p-4">
          <div className="grid grid-cols-3 gap-2 text-center">
            <Metric label="Damage" value={`×${plan.offense.toFixed(1)}`} />
            <Metric label="Survivability" value={`×${plan.defense.toFixed(1)}`} />
            <Metric label="Perks used" value={`${plan.used}/${plan.budget}`} />
          </div>
          <div className="flex flex-col gap-2">
            {SKILLS.filter((s) => needs.has(s.id)).sort((a, b) => plan.bySkill.findIndex((x) => x.id === a.id) - plan.bySkill.findIndex((x) => x.id === b.id)).map((s) => (
              <div key={s.id} className="text-sm">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{s.name}</span>
                  <Badge variant="secondary" className="tabular-nums">{plan.bySkill.find((x) => x.id === s.id)?.perks}</Badge>
                  <span className="text-muted-foreground ml-auto text-xs tabular-nums">needs {SKILL_BY_ID[s.id].name} {needs.get(s.id)}</span>
                </div>
                <p className="text-muted-foreground mt-0.5 text-xs">
                  {s.perks.filter((p) => plan.perks[p.id]).map((p) => p.name + (p.ranks.length > 1 ? ` ${plan.perks[p.id]}/${p.ranks.length}` : '')).join(', ')}
                </p>
              </div>
            ))}
          </div>
          <Button onClick={apply} disabled={plan.used === 0}><Wand2 /> Apply to this build</Button>
        </div>

        <p className="text-muted-foreground text-xs">
          How it works: bonuses multiply, so each perk is scored by the logarithm of its multiplier. That makes the total additive, and an exact search of each
          tree plus a knapsack across all 18 finds the true best set for the model. Flat bonuses such as Overdraw are exact; effects without a single number
          (stagger, paralysis, detection, spell cost) use estimated values, and Alchemy is not modelled. Multipliers are relative to taking no perks.
        </p>
      </CardContent>
    </Card>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="font-display text-2xl leading-none tabular-nums">{value}</div>
      <div className="text-muted-foreground mt-1.5 text-[11px]">{label}</div>
    </div>
  )
}
