import { BookMarked, Compass, Map as MapIcon, Sparkles, TrendingUp } from 'lucide-react'
import { useState } from 'react'

import { PRESETS } from '@/data/presets'
import { SKILLS } from '@/data/skills'
import { Toaster } from '@/components/ui/sonner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { BuildBar, Header } from '@/features/Header'
import { BuildsTab } from '@/features/BuildsTab'
import { InsightsCard } from '@/features/Insights'
import { LevelTab } from '@/features/LevelTab'
import { OptimizerCard } from '@/features/Optimizer'
import { PerksTab } from '@/features/PerksTab'
import { QuestsTab } from '@/features/QuestsTab'
import { StoreProvider, useStore } from '@/lib/store'

const slug = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, '-')

function Shell() {
  const { build } = useStore()
  const [tab, setTab] = useState('perks')
  return (
    <>
      <Header />
      <main className="mx-auto max-w-7xl px-4 pb-16">
        <BuildBar />
        <Tabs value={tab} onValueChange={setTab} className="gap-5">
          <TabsList className="w-full sm:w-fit [&_svg]:hidden sm:[&_svg]:block">
            <TabsTrigger value="perks"><Sparkles /> Perks</TabsTrigger>
            <TabsTrigger value="advisor"><Compass /> Advisor</TabsTrigger>
            <TabsTrigger value="level"><TrendingUp /> Level</TabsTrigger>
            <TabsTrigger value="quests"><MapIcon /> Quests</TabsTrigger>
            <TabsTrigger value="builds"><BookMarked /> Builds</TabsTrigger>
          </TabsList>
          {/* Re-key on build id so a newly loaded build opens on its own main skill. */}
          <TabsContent value="perks"><PerksTab key={build.id} onAdvisor={() => setTab('advisor')} /></TabsContent>
          <TabsContent value="advisor">
            <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
              <InsightsCard limit={8} />
              <OptimizerCard />
            </div>
          </TabsContent>
          <TabsContent value="level"><LevelTab /></TabsContent>
          <TabsContent value="quests"><QuestsTab /></TabsContent>
          <TabsContent value="builds"><BuildsTab onOpen={() => { setTab('perks'); window.scrollTo({ top: 0 }) }} /></TabsContent>
        </Tabs>
      </main>
      <footer className="text-muted-foreground mx-auto flex max-w-7xl flex-col gap-3 px-4 pb-8 text-xs">
        <nav aria-label="Build guides" className="flex flex-wrap gap-x-3 gap-y-1">
          <span className="text-foreground/80">Build guides:</span>
          {PRESETS.map((p) => <a key={p.id} className="hover:text-foreground underline-offset-2 hover:underline" href={`${import.meta.env.BASE_URL}builds/${p.id}/`}>{p.name}</a>)}
        </nav>
        <nav aria-label="Perk trees" className="flex flex-wrap gap-x-3 gap-y-1">
          <span className="text-foreground/80">Perk trees:</span>
          {SKILLS.map((s) => <a key={s.id} className="hover:text-foreground underline-offset-2 hover:underline" href={`${import.meta.env.BASE_URL}skills/${slug(s.name)}/`}>{s.name}</a>)}
        </nav>
        <p>Unofficial fan-made planner for The Elder Scrolls V: Skyrim Special Edition (vanilla perk trees). Not affiliated with Bethesda Softworks.</p>
      </footer>
      <Toaster />
    </>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}
