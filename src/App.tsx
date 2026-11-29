import { BookMarked, Map as MapIcon, Sparkles, TrendingUp } from 'lucide-react'
import { useState } from 'react'

import { Toaster } from '@/components/ui/sonner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { BuildBar, Header } from '@/features/Header'
import { BuildsTab } from '@/features/BuildsTab'
import { LevelTab } from '@/features/LevelTab'
import { PerksTab } from '@/features/PerksTab'
import { QuestsTab } from '@/features/QuestsTab'
import { StoreProvider, useStore } from '@/lib/store'

function Shell() {
  const { build } = useStore()
  const [tab, setTab] = useState('perks')
  return (
    <>
      <Header />
      <main className="mx-auto max-w-7xl px-4 pb-16">
        <BuildBar />
        <Tabs value={tab} onValueChange={setTab} className="gap-5">
          <TabsList className="w-full sm:w-fit">
            <TabsTrigger value="perks"><Sparkles /> Perks</TabsTrigger>
            <TabsTrigger value="level"><TrendingUp /> Level</TabsTrigger>
            <TabsTrigger value="quests"><MapIcon /> Quests</TabsTrigger>
            <TabsTrigger value="builds"><BookMarked /> Builds</TabsTrigger>
          </TabsList>
          {/* Re-key on build id so a newly loaded build opens on its own main skill. */}
          <TabsContent value="perks"><PerksTab key={build.id} /></TabsContent>
          <TabsContent value="level"><LevelTab /></TabsContent>
          <TabsContent value="quests"><QuestsTab /></TabsContent>
          <TabsContent value="builds"><BuildsTab onOpen={() => { setTab('perks'); window.scrollTo({ top: 0 }) }} /></TabsContent>
        </Tabs>
      </main>
      <footer className="text-muted-foreground mx-auto max-w-7xl px-4 pb-8 text-xs">
        Unofficial fan-made planner for The Elder Scrolls V: Skyrim Special Edition (vanilla perk trees). Not affiliated with Bethesda Softworks.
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
