import { Crown, Minus, Plus, RotateCcw, Undo2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Slider } from '@/components/ui/slider'
import { BASE_SKILL } from '@/data/races'
import { GROUPS, PERK_BY_ID, SKILL_BY_ID, SKILLS, type SkillId } from '@/data/skills'
import {
  addPerkRank, makeLegendary, MAX_SKILL, perksUsed, perkState, rankOf, removePerkRank, setSkill, skillFloorForPerks,
  startingSkills, undoLegendary, type Build,
} from '@/lib/engine'
import { useStore } from '@/lib/store'
import { cn } from '@/lib/utils'
import { InsightsCard } from './Insights'
import { PerkTree } from './PerkTree'

const GROUP_TEXT = { warrior: 'text-warrior', mage: 'text-mage', thief: 'text-thief' } as const
const GROUP_BG = { warrior: 'bg-warrior', mage: 'bg-mage', thief: 'bg-thief' } as const

export function PerksTab({ onAdvisor }: { onAdvisor?: () => void }) {
  const { build, update } = useStore()
  const [skillId, setSkillId] = useState<SkillId>(() => {
    // The static skill pages link here with ?skill=<id>.
    const asked = new URLSearchParams(window.location.search).get('skill') as SkillId | null
    if (asked && SKILL_BY_ID[asked]) return asked
    const first = Object.keys(build.perks)[0]
    return first ? PERK_BY_ID[first].skill : 'oneHanded'
  })
  const [selected, setSelected] = useState<string | null>(null)
  const skill = SKILL_BY_ID[skillId]
  const perk = selected && PERK_BY_ID[selected]?.skill === skillId ? PERK_BY_ID[selected] : null

  const take = (id: string) => {
    const p = PERK_BY_ID[id]
    const next = addPerkRank(build, id)
    const extra = perksUsed(next) - perksUsed(build) - 1
    const raised = next.skills[p.skill] > build.skills[p.skill]
    if (extra > 0 || raised) {
      toast(`${p.name} taken`, {
        description: [
          extra > 0 && `${extra} prerequisite perk${extra > 1 ? 's' : ''} added`,
          raised && `${SKILL_BY_ID[p.skill].name} raised to ${next.skills[p.skill]}`,
        ].filter(Boolean).join(' · '),
      })
    }
    update((b) => addPerkRank(b, id))
  }

  const onSelect = (id: string) => {
    // First tap reads, second tap takes — safe on touch screens.
    if (selected === id && rankOf(build, id) < PERK_BY_ID[id].ranks.length) take(id)
    else setSelected(id)
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[15rem_minmax(0,1fr)_20rem]">
      <SkillPicker build={build} active={skillId} onPick={(id) => { setSkillId(id); setSelected(null) }} />

      <Card className="gap-0 overflow-hidden py-0">
        <SkillHeader build={build} skillId={skillId} />
        <PerkTree skill={skill} build={build} selected={selected} onSelect={onSelect} />
      </Card>

      <div className="flex flex-col gap-4">
        <Card>
          <CardContent className="flex flex-col gap-3">
            {perk ? (
              <PerkDetail build={build} perkId={perk.id} onTake={() => take(perk.id)} onRemove={() => update((b) => removePerkRank(b, perk.id))} />
            ) : (
              <p className="text-muted-foreground text-sm">
                Tap a star to read the perk. Tap it again to take it — the planner adds any prerequisites and raises the skill for you.
              </p>
            )}
          </CardContent>
        </Card>
        <Legend group={skill.group} />
        <InsightsCard limit={3} onMore={onAdvisor} />
      </div>
    </div>
  )
}

function SkillPicker({ build, active, onPick }: { build: Build; active: SkillId; onPick: (id: SkillId) => void }) {
  const ref = useRef<HTMLElement>(null)
  // On phones the picker is a horizontal strip: keep the active skill in view without moving the page.
  useEffect(() => {
    const nav = ref.current
    const el = nav?.querySelector<HTMLElement>('[aria-current="true"]')
    if (nav && el && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: el.offsetLeft - nav.clientWidth / 2 + el.clientWidth / 2 })
  }, [active])
  return (
    <nav ref={ref} aria-label="Skills" className="no-scrollbar relative -mx-4 flex gap-4 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:gap-3 lg:overflow-visible lg:px-0">
      {GROUPS.map((g) => (
        <div key={g.id} className="flex shrink-0 gap-1.5 lg:flex-col lg:gap-0.5">
          <div className={cn('font-display hidden px-2 pb-1 text-xs tracking-widest uppercase lg:block', GROUP_TEXT[g.id])}>{g.name}</div>
          {SKILLS.filter((s) => s.group === g.id).map((s) => {
            const used = perksUsed(build, s.id)
            const on = s.id === active
            return (
              <button
                key={s.id}
                onClick={() => onPick(s.id)}
                aria-current={on}
                className={cn(
                  'flex shrink-0 items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors lg:border-transparent lg:py-1.5',
                  on ? 'bg-accent border-input text-foreground' : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground border-transparent bg-white/[0.03] lg:bg-transparent',
                )}
              >
                <span className={cn('size-1.5 shrink-0 rounded-full', GROUP_BG[g.id])} />
                <span className="whitespace-nowrap lg:flex-1">{s.name}</span>
                <span className="tabular-nums opacity-70">{build.skills[s.id]}</span>
                {used > 0 && <Badge className="h-5 min-w-5 px-1 tabular-nums">{used}</Badge>}
              </button>
            )
          })}
        </div>
      ))}
    </nav>
  )
}

function SkillHeader({ build, skillId }: { build: Build; skillId: SkillId }) {
  const { update } = useStore()
  const skill = SKILL_BY_ID[skillId]
  const level = build.skills[skillId]
  const resets = build.legendary[skillId] ?? 0
  const floor = resets > 0 ? BASE_SKILL : startingSkills(build.race)[skillId]
  const used = perksUsed(build, skillId)
  const total = skill.perks.reduce((n, p) => n + p.ranks.length, 0)

  const onSlide = (v: number) => {
    const lock = skillFloorForPerks(build, skillId)
    // Dragging below a taken perk's requirement would silently drop it, so the slider stops there.
    update((b) => setSkill(b, skillId, Math.max(v, lock)))
  }

  return (
    <div className="flex flex-col gap-3 border-b p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display flex items-center gap-2 text-xl tracking-wide">
            {skill.name}
            {resets > 0 && (
              <Badge variant="outline" className="border-primary/50 text-primary font-sans">
                <Crown /> Legendary{resets > 1 ? ` ×${resets}` : ''}
              </Badge>
            )}
          </h2>
          <p className="text-muted-foreground text-sm">{skill.blurb}</p>
        </div>
        <div className="shrink-0 text-right">
          <div className="font-display text-3xl leading-none tabular-nums">{level}</div>
          <div className="text-muted-foreground mt-1 text-xs tabular-nums">{used}/{total} perks</div>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <Slider aria-label={`${skill.name} skill level`} min={floor} max={MAX_SKILL} step={1} value={[level]} onValueChange={([v]) => onSlide(v)} />
        {level >= MAX_SKILL ? (
          <Button size="sm" variant="outline" onClick={() => update((b) => makeLegendary(b, skillId))} title="Reset to 15, refund perks, keep levelling">
            <Crown /> Make Legendary
          </Button>
        ) : resets > 0 ? (
          <Button size="sm" variant="ghost" onClick={() => update((b) => undoLegendary(b, skillId))} title="Undo the last Legendary reset">
            <Undo2 /> Undo
          </Button>
        ) : (
          used > 0 && (
            <Button
              size="sm" variant="ghost"
              onClick={() => update((b) => ({ ...b, perks: Object.fromEntries(Object.entries(b.perks).filter(([id]) => PERK_BY_ID[id].skill !== skillId)) }))}
            >
              <RotateCcw /> Clear
            </Button>
          )
        )}
      </div>
    </div>
  )
}

function PerkDetail({ build, perkId, onTake, onRemove }: { build: Build; perkId: string; onTake: () => void; onRemove: () => void }) {
  const perk = PERK_BY_ID[perkId]
  const rank = rankOf(build, perkId)
  const state = perkState(build, perk)
  const maxed = rank >= perk.ranks.length
  const nextReq = maxed ? null : perk.ranks[rank]
  const skillName = SKILL_BY_ID[perk.skill].name
  const missing = perk.requires.length > 0 && !perk.requires.some((r) => rankOf(build, r) > 0)

  return (
    <>
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-display text-lg leading-tight tracking-wide">{perk.name}</h3>
        <Badge variant={rank > 0 ? 'default' : 'secondary'} className="tabular-nums">{rank}/{perk.ranks.length}</Badge>
      </div>
      <p className="text-sm">{perk.desc}</p>
      <dl className="text-muted-foreground grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
        <dt>Requires</dt>
        <dd className="text-foreground/90 tabular-nums">
          {skillName} {perk.ranks.join(' / ')}
        </dd>
        {perk.requires.length > 0 && (
          <>
            <dt>After</dt>
            <dd className="text-foreground/90">{perk.requires.map((r) => PERK_BY_ID[r].name).join(' or ')}</dd>
          </>
        )}
      </dl>
      {!maxed && (state === 'needsSkill' || missing || (nextReq !== null && nextReq > build.skills[perk.skill])) && (
        <p className="text-muted-foreground text-xs">
          Taking it will{' '}
          {[
            missing && 'add the missing prerequisites',
            nextReq !== null && nextReq > build.skills[perk.skill] && `raise ${skillName} to ${nextReq}`,
          ].filter(Boolean).join(' and ')}
          .
        </p>
      )}
      <div className="flex gap-2">
        <Button className="flex-1" onClick={onTake} disabled={maxed}>
          <Plus /> {maxed ? 'Maxed' : rank > 0 ? 'Next rank' : 'Take perk'}
        </Button>
        <Button variant="outline" onClick={onRemove} disabled={rank === 0} aria-label="Remove a rank">
          <Minus />
        </Button>
      </div>
    </>
  )
}

function Legend({ group }: { group: 'warrior' | 'mage' | 'thief' }) {
  const dot = 'inline-block size-3 rounded-full border-[1.5px]'
  return (
    <div className="text-muted-foreground grid grid-cols-2 gap-x-4 gap-y-1.5 px-1 text-xs">
      <span className="flex items-center gap-2"><i className={cn(dot, 'bg-primary border-primary')} /> Taken</span>
      <span className="flex items-center gap-2"><i className={cn(dot, 'border-white')} /> Available</span>
      <span className="flex items-center gap-2"><i className={cn(dot, group === 'warrior' ? 'border-warrior' : group === 'mage' ? 'border-mage' : 'border-thief')} /> Needs skill</span>
      <span className="flex items-center gap-2"><i className={cn(dot, 'border-white/30')} /> Locked</span>
    </div>
  )
}
