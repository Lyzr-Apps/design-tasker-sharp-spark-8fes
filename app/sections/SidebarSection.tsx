'use client'

import { HiOutlineSquares2X2, HiOutlineCog6Tooth } from 'react-icons/hi2'

interface SidebarSectionProps {
  activeView: 'dashboard' | 'settings'
  onNavigate: (view: 'dashboard' | 'settings') => void
}

const NAV_ITEMS: { id: 'dashboard' | 'settings'; label: string; icon: typeof HiOutlineSquares2X2 }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: HiOutlineSquares2X2 },
  { id: 'settings', label: 'Settings', icon: HiOutlineCog6Tooth },
]

export default function SidebarSection({ activeView, onNavigate }: SidebarSectionProps) {
  return (
    <aside className="w-60 h-screen border-r-2 border-foreground bg-muted flex flex-col shrink-0">
      <div className="p-6 border-b-2 border-foreground">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-sm font-mono">DF</span>
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight leading-tight">DesignFlow</h1>
            <p className="text-xs text-muted-foreground font-medium">Task Manager</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 py-4">
        <p className="px-6 text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3">Navigation</p>
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id
          const Icon = item.icon
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center gap-3 px-6 py-3 text-sm font-medium transition-colors text-left ${isActive ? 'bg-background border-l-4 border-primary font-bold' : 'border-l-4 border-transparent hover:bg-background/60'}`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'text-primary' : 'text-muted-foreground'}`} />
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>

      <div className="p-6 border-t-2 border-foreground">
        <div className="space-y-1">
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Agents</p>
          <div className="space-y-1 text-xs">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-primary inline-block" />
              <span className="text-muted-foreground">Task Orchestrator</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-primary inline-block" />
              <span className="text-muted-foreground">Notion Collector</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-primary inline-block" />
              <span className="text-muted-foreground">Gmail Collector</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-primary inline-block" />
              <span className="text-muted-foreground">Task Prioritizer</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-secondary inline-block" />
              <span className="text-muted-foreground">Deadline Reminder</span>
            </div>
          </div>
        </div>
      </div>
    </aside>
  )
}
