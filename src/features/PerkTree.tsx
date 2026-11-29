import { useMemo } from 'react'

import type { Skill } from '@/data/skills'
import { perkState, rankOf, type Build, type PerkState } from '@/lib/engine'
import { layoutSkill } from '@/lib/layout'
import { cn } from '@/lib/utils'

const W = 400
const H = 440
const PAD_X = 44
const PAD_TOP = 34
const PAD_BOTTOM = 54

function wrap(name: string): string[] {
  const words = name.split(' ')
  if (name.length <= 12 || words.length === 1) return [name]
  // Split into two lines of the most even length.
  let best = 1
  let bestDiff = Infinity
  for (let i = 1; i < words.length; i++) {
    const diff = Math.abs(words.slice(0, i).join(' ').length - words.slice(i).join(' ').length)
    if (diff < bestDiff) {
      bestDiff = diff
      best = i
    }
  }
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')]
}

/** Deterministic background stars so each constellation has its own sky. */
function sky(seed: string) {
  let h = 2166136261
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  const rnd = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)), ((h >>> 0) % 10000) / 10000)
  return Array.from({ length: 70 }, () => ({ x: rnd() * W, y: rnd() * H, r: 0.3 + rnd() * 0.9, o: 0.15 + rnd() * 0.5 }))
}

const STATE_LABEL: Record<PerkState, string> = {
  maxed: 'taken',
  partial: 'partly taken',
  available: 'available',
  needsSkill: 'needs a higher skill',
  locked: 'needs a prerequisite',
}

export function PerkTree({
  skill, build, selected, onSelect,
}: {
  skill: Skill
  build: Build
  selected: string | null
  onSelect: (perkId: string) => void
}) {
  const nodes = useMemo(() => layoutSkill(skill), [skill])
  const stars = useMemo(() => sky(skill.id), [skill.id])
  const pos = useMemo(() => {
    const m = new Map<string, { x: number; y: number }>()
    for (const n of nodes) m.set(n.perk.id, { x: PAD_X + n.x * (W - PAD_X * 2), y: H - PAD_BOTTOM - n.y * (H - PAD_TOP - PAD_BOTTOM) })
    return m
  }, [nodes])
  const color = `var(--${skill.group})`

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full select-none" role="group" aria-label={`${skill.name} perk tree`}>
      <defs>
        <radialGradient id={`glow-${skill.id}`} cx="50%" cy="100%" r="90%">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="70%" stopColor={color} stopOpacity="0" />
        </radialGradient>
        <filter id="star-glow" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      <rect width={W} height={H} fill={`url(#glow-${skill.id})`} />
      {stars.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="white" opacity={s.o} />
      ))}

      {nodes.flatMap(({ perk }) =>
        perk.requires.map((r) => {
          const a = pos.get(r)!
          const b = pos.get(perk.id)!
          const lit = rankOf(build, r) > 0 && rankOf(build, perk.id) > 0
          return (
            <line
              key={`${r}-${perk.id}`}
              x1={a.x} y1={a.y} x2={b.x} y2={b.y}
              stroke={lit ? 'var(--primary)' : 'white'}
              strokeOpacity={lit ? 0.95 : 0.16}
              strokeWidth={lit ? 2 : 1.2}
              strokeDasharray={lit ? undefined : '3 4'}
            />
          )
        }),
      )}

      {nodes.map(({ perk }) => {
        const p = pos.get(perk.id)!
        const state = perkState(build, perk)
        const rank = rankOf(build, perk.id)
        const taken = rank > 0
        const isSelected = selected === perk.id
        const lines = wrap(perk.name)
        return (
          <g
            key={perk.id}
            role="button"
            tabIndex={0}
            aria-pressed={isSelected}
            aria-label={`${perk.name}, ${rank} of ${perk.ranks.length}, ${STATE_LABEL[state]}`}
            className="cursor-pointer outline-none [&:focus-visible>.ring]:opacity-100"
            onClick={() => onSelect(perk.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onSelect(perk.id)
              }
            }}
          >
            {/* generous touch target */}
            <circle cx={p.x} cy={p.y + 6} r={24} fill="transparent" />
            {taken && <circle cx={p.x} cy={p.y} r={11} fill="var(--primary)" opacity={0.7} filter="url(#star-glow)" />}
            <circle className="ring" cx={p.x} cy={p.y} r={17} fill="none" stroke="white" strokeWidth={1.5} opacity={isSelected ? 0.9 : 0} strokeDasharray="2 3" />
            <circle
              cx={p.x} cy={p.y} r={perk.ranks.length > 1 ? 11 : state === 'maxed' ? 9 : 8}
              fill={state === 'maxed' ? 'var(--primary)' : state === 'partial' ? 'oklch(0.5 0.08 82)' : 'var(--background)'}
              stroke={taken ? 'var(--primary)' : state === 'available' ? 'white' : state === 'needsSkill' ? color : 'white'}
              strokeOpacity={taken || state === 'available' ? 1 : state === 'needsSkill' ? 0.75 : 0.28}
              strokeWidth={state === 'available' ? 2 : 1.5}
            />
            {perk.ranks.length > 1 && (
              <text x={p.x} y={p.y + 3} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={state === 'maxed' ? 'var(--primary-foreground)' : 'white'} opacity={taken ? 1 : 0.6}>
                {rank}/{perk.ranks.length}
              </text>
            )}
            <text
              x={p.x} y={p.y + (perk.ranks.length > 1 ? 25 : 22)} textAnchor="middle" fontSize={9.5}
              className={cn('font-sans', taken ? 'fill-primary' : state === 'locked' ? 'fill-muted-foreground/70' : 'fill-foreground/90')}
              fontWeight={taken || isSelected ? 600 : 400}
              paintOrder="stroke" stroke="var(--background)" strokeWidth={3} strokeOpacity={0.85}
            >
              {lines.map((l, i) => (
                <tspan key={i} x={p.x} dy={i === 0 ? 0 : 10.5}>{l}</tspan>
              ))}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
