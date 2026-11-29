import { AlertTriangle, ArrowRight, Compass, Lightbulb, Link2, TrendingDown, TrendingUp } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { SKILL_BY_ID } from '@/data/skills'
import { analyze, type Suggestion, type SuggestionKind } from '@/lib/analysis'
import { useStore } from '@/lib/store'
import { cn } from '@/lib/utils'

const KIND: Record<SuggestionKind, { label: string; icon: typeof Lightbulb; tone: string }> = {
  conflict: { label: 'Conflict', icon: AlertTriangle, tone: 'text-destructive' },
  synergy: { label: 'Synergy', icon: Link2, tone: 'text-primary' },
  next: { label: 'Next perk', icon: ArrowRight, tone: 'text-thief' },
  tip: { label: 'Tip', icon: Lightbulb, tone: 'text-mage' },
}

export function ArchetypeBadge() {
  const { build } = useStore()
  const a = useMemo(() => analyze(build), [build])
  return (
    <Badge variant="outline" className="border-primary/40 h-8 gap-1.5 px-2.5 text-sm font-normal">
      <Compass className="text-primary !size-3.5" />
      <span className="font-medium">{a.title}</span>
      <span className="text-muted-foreground hidden sm:inline">· {a.kind}</span>
    </Badge>
  )
}

export function InsightsCard({ limit, onMore }: { limit?: number; onMore?: () => void }) {
  const { build, update } = useStore()
  const a = useMemo(() => analyze(build), [build])
  const [showAll, setShowAll] = useState(false)
  const cap = showAll ? Infinity : (limit ?? 6)
  const shown = a.suggestions.slice(0, cap)
  const pct = (v: number) => Math.round(v * 100)

  const apply = (s: Suggestion) => {
    if (!s.action) return
    const before = build
    update(s.action.apply)
    toast(s.action.label, { action: { label: 'Undo', onClick: () => update(() => before) } })
  }

  return (
    <Card>
      <CardHeader>
        <CardDescription className="text-[11px] tracking-widest uppercase">What this build is</CardDescription>
        <CardTitle className="font-display text-xl tracking-wide">
          {a.title}
          {a.secondary && <span className="text-muted-foreground"> / {a.secondary}</span>}
        </CardTitle>
        <CardDescription>{a.kind}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div>
          <div className="bg-muted flex h-2 overflow-hidden rounded-full" role="img" aria-label={`Warrior ${pct(a.shares.warrior)}%, Mage ${pct(a.shares.mage)}%, Thief ${pct(a.shares.thief)}%`}>
            <div className="bg-warrior transition-all" style={{ width: `${a.shares.warrior * 100}%` }} />
            <div className="bg-mage transition-all" style={{ width: `${a.shares.mage * 100}%` }} />
            <div className="bg-thief transition-all" style={{ width: `${a.shares.thief * 100}%` }} />
          </div>
          <div className="mt-1.5 flex justify-between text-xs tabular-nums">
            <span className="text-warrior">Warrior {pct(a.shares.warrior)}%</span>
            <span className="text-mage">Mage {pct(a.shares.mage)}%</span>
            <span className="text-thief">Thief {pct(a.shares.thief)}%</span>
          </div>
        </div>

        {a.topSkills.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {a.topSkills.slice(0, 5).map((s) => (
              <Badge key={s.id} variant="secondary" className="tabular-nums">{SKILL_BY_ID[s.id].name} {s.perks}</Badge>
            ))}
          </div>
        )}

        {a.drift && (
          <div className="rounded-lg border p-3 text-sm">
            <div className="text-muted-foreground mb-2 text-xs">Since it started as <span className="text-foreground">{a.drift.from}</span></div>
            <div className="flex flex-wrap gap-x-3 gap-y-1">
              {a.drift.changes.slice(0, 6).map((c) => (
                <span key={c.id} className={cn('flex items-center gap-1 tabular-nums', c.delta > 0 ? 'text-thief' : 'text-warrior')}>
                  {c.delta > 0 ? <TrendingUp className="size-3.5" /> : <TrendingDown className="size-3.5" />}
                  {SKILL_BY_ID[c.id].name} {c.delta > 0 ? '+' : '−'}{Math.abs(c.delta)}
                </span>
              ))}
            </div>
          </div>
        )}

        {a.suggestions.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            {a.topSkills.length ? 'Nothing clashes and no obvious perk is going begging.' : 'Take a few perks and suggestions will appear here.'}
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {shown.map((s) => {
              const k = KIND[s.kind]
              return (
                <li key={s.id} className="flex gap-2.5">
                  <k.icon className={cn('mt-0.5 size-4 shrink-0', k.tone)} aria-hidden />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium">
                      <span className="sr-only">{k.label}: </span>
                      {s.title}
                    </div>
                    <p className="text-muted-foreground mt-0.5 text-xs">{s.body}</p>
                    {s.action && (
                      <Button size="sm" variant="outline" className="mt-2 h-7 text-xs" onClick={() => apply(s)}>
                        {s.action.label}
                      </Button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
        {a.suggestions.length > shown.length && (
          <Button variant="ghost" size="sm" className="self-start" onClick={() => (onMore ? onMore() : setShowAll(true))}>
            {a.suggestions.length - shown.length} more suggestion{a.suggestions.length - shown.length > 1 ? 's' : ''}
          </Button>
        )}
        {a.suggestions.some((s) => s.action?.label.startsWith('Refund')) && (
          <p className="text-muted-foreground border-t pt-3 text-xs">
            In game, a refund means making the skill Legendary at 100, or spending a dragon soul per tree after finishing the Dragonborn main quest.
          </p>
        )}
      </CardContent>
    </Card>
  )
}
