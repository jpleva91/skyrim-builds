import { ArrowDown, ArrowUp, ListPlus, MapPin, Plus, Search, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { routeToSteps } from '@/data/presets'
import { QUEST_BY_ID, QUESTS, ROUTES, type QuestLine } from '@/data/quests'
import { computeStats, type QuestStep } from '@/lib/engine'
import { useStore } from '@/lib/store'
import { cn } from '@/lib/utils'

const LINE_COLOR: Partial<Record<QuestLine, string>> = {
  'Main Quest': 'border-primary/50 text-primary',
  Companions: 'border-warrior/50 text-warrior',
  'Civil War': 'border-warrior/50 text-warrior',
  'College of Winterhold': 'border-mage/50 text-mage',
  'Thieves Guild': 'border-thief/50 text-thief',
  'Dark Brotherhood': 'border-thief/50 text-thief',
  Daedric: 'border-fuchsia-400/50 text-fuchsia-300',
  'Standing Stone': 'border-sky-300/50 text-sky-200',
}

export function QuestsTab() {
  const { build, update } = useStore()
  const level = computeStats(build).level
  const steps = build.quests
  const done = steps.filter((q) => q.done).length
  const setSteps = (fn: (q: QuestStep[]) => QuestStep[]) => update((b) => ({ ...b, quests: fn(b.quests) }))
  const move = (i: number, d: -1 | 1) =>
    setSteps((q) => {
      const next = [...q]
      const j = i + d
      if (j < 0 || j >= next.length) return q
      ;[next[i], next[j]] = [next[j], next[i]]
      return next
    })

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="font-display tracking-wide">Quest order</CardTitle>
              <CardDescription>The route this build plays through. Tick steps off as you go.</CardDescription>
            </div>
            <AddQuestDialog existing={steps} onAdd={(s) => setSteps((q) => [...q, s])} />
          </div>
          {steps.length > 0 && (
            <div className="flex items-center gap-3 pt-2">
              <Progress value={(done / steps.length) * 100} />
              <span className="text-muted-foreground text-xs whitespace-nowrap tabular-nums">{done} / {steps.length}</span>
            </div>
          )}
        </CardHeader>
        <CardContent>
          {steps.length === 0 ? (
            <p className="text-muted-foreground py-8 text-center text-sm">No quests yet. Load a premade route or add quests one at a time.</p>
          ) : (
            <ol className="flex flex-col">
              {steps.map((step, i) => {
                const quest = QUEST_BY_ID[step.id]
                const gated = quest?.minLevel && quest.minLevel > level
                return (
                  <li key={`${step.id}-${i}`} className="group flex items-start gap-3 border-b py-3 last:border-0">
                    <span className="text-muted-foreground w-5 pt-0.5 text-right text-xs tabular-nums">{i + 1}</span>
                    <Checkbox
                      className="mt-0.5"
                      checked={!!step.done}
                      aria-label={`Mark ${quest?.name ?? step.label} done`}
                      onCheckedChange={(v) => setSteps((q) => q.map((s, k) => (k === i ? { ...s, done: v === true } : s)))}
                    />
                    <div className={cn('min-w-0 flex-1', step.done && 'opacity-50')}>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className={cn('text-sm font-medium', step.done && 'line-through')}>{quest?.name ?? step.label ?? step.id}</span>
                        {quest && <Badge variant="outline" className={cn('text-[10px]', LINE_COLOR[quest.line])}>{quest.line}</Badge>}
                        {quest?.minLevel && (
                          <Badge variant={gated ? 'destructive' : 'secondary'} className="text-[10px] tabular-nums">Lvl {quest.minLevel}+</Badge>
                        )}
                      </div>
                      {quest && (
                        <p className="text-muted-foreground mt-1 text-xs">
                          <MapPin className="mr-1 inline size-3 -translate-y-px" />
                          {quest.where} — {quest.why}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 gap-0.5">
                      <Button size="icon" variant="ghost" className="size-8" disabled={i === 0} aria-label="Move up" onClick={() => move(i, -1)}><ArrowUp /></Button>
                      <Button size="icon" variant="ghost" className="size-8" disabled={i === steps.length - 1} aria-label="Move down" onClick={() => move(i, 1)}><ArrowDown /></Button>
                      <Button size="icon" variant="ghost" className="text-muted-foreground hover:text-destructive size-8" aria-label="Remove" onClick={() => setSteps((q) => q.filter((_, k) => k !== i))}><Trash2 /></Button>
                    </div>
                  </li>
                )
              })}
            </ol>
          )}
        </CardContent>
      </Card>

      <Card className="self-start">
        <CardHeader>
          <CardTitle className="font-display tracking-wide">Premade routes</CardTitle>
          <CardDescription>Replace the list, or add a route’s missing steps to the end.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {ROUTES.map((r) => (
            <div key={r.id} className="rounded-lg border p-3">
              <div className="text-sm font-medium">{r.name}</div>
              <p className="text-muted-foreground mt-0.5 text-xs">{r.summary}</p>
              <div className="mt-2.5 flex items-center gap-2">
                <Button size="sm" variant="secondary" onClick={() => setSteps(() => routeToSteps(r.id))}>Use</Button>
                <Button
                  size="sm" variant="ghost"
                  onClick={() => setSteps((q) => [...q, ...routeToSteps(r.id).filter((s) => !q.some((x) => x.id === s.id))])}
                >
                  <ListPlus /> Append
                </Button>
                <span className="text-muted-foreground ml-auto text-xs tabular-nums">{r.steps.length} steps</span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}

function AddQuestDialog({ existing, onAdd }: { existing: QuestStep[]; onAdd: (s: QuestStep) => void }) {
  const [query, setQuery] = useState('')
  const [custom, setCustom] = useState('')
  const results = useMemo(() => {
    const t = query.trim().toLowerCase()
    return QUESTS.filter((x) => !t || `${x.name} ${x.line} ${x.where}`.toLowerCase().includes(t))
  }, [query])
  const addCustom = () => {
    if (!custom.trim()) return
    onAdd({ id: `custom:${crypto.randomUUID()}`, label: custom.trim() })
    setCustom('')
  }
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="sm"><Plus /> Add</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add to the quest order</DialogTitle>
          <DialogDescription>Pick from the catalog or write your own step.</DialogDescription>
        </DialogHeader>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); addCustom() }}>
          <Input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Custom step, e.g. Buy Breezehome" maxLength={200} aria-label="Custom step" />
          <Button type="submit" variant="secondary" disabled={!custom.trim()}>Add</Button>
        </form>
        <div className="relative">
          <Search className="text-muted-foreground pointer-events-none absolute top-2.5 left-3 size-4" />
          <Input className="pl-9" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search quests, factions, places" aria-label="Search quests" />
        </div>
        <ul className="-mx-2 flex max-h-[45dvh] flex-col overflow-y-auto">
          {results.map((x) => {
            const added = existing.some((s) => s.id === x.id)
            return (
              <li key={x.id}>
                <button
                  disabled={added}
                  onClick={() => onAdd({ id: x.id })}
                  className="hover:bg-accent flex w-full items-center gap-3 rounded-md px-2 py-2 text-left disabled:opacity-40"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-sm">{x.name}</div>
                    <div className="text-muted-foreground truncate text-xs">{x.line} · {x.where}</div>
                  </div>
                  <span className="text-muted-foreground text-xs">{added ? 'Added' : <Plus className="size-4" />}</span>
                </button>
              </li>
            )
          })}
          {results.length === 0 && <li className="text-muted-foreground px-2 py-6 text-center text-sm">No quests match.</li>}
        </ul>
      </DialogContent>
    </Dialog>
  )
}
