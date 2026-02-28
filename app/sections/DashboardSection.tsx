'use client'

import React, { useState } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import { SiNotion, SiGmail } from 'react-icons/si'
import { HiOutlineArrowPath, HiOutlineXMark, HiOutlineFunnel, HiOutlineExclamationTriangle, HiOutlineClock, HiOutlineCheckCircle, HiOutlineArrowTopRightOnSquare } from 'react-icons/hi2'

const MANAGER_AGENT_ID = '69a2e747db590d7e1ae9c8e2'

interface Task {
  title: string
  deadline: string
  status: string
  project: string
  description: string
  source: string
  source_url: string
  priority: string
  priority_reason: string
}

interface Summary {
  total_tasks: number
  critical_count: number
  high_count: number
  medium_count: number
  low_count: number
  overdue_count: number
  due_today_count: number
}

interface SyncStatus {
  notion_status: string
  gmail_status: string
  prioritization_status: string
}

interface AgentData {
  prioritized_tasks?: Task[]
  summary?: Summary
  sync_status?: SyncStatus
  message?: string
}

function parseAgentResponse(result: any): AgentData | null {
  if (!result?.success || !result?.response) return null
  let data = result.response.result
  if (typeof data === 'string') {
    try { data = JSON.parse(data) } catch { return null }
  }
  if (data?.result && typeof data.result === 'object') {
    data = data.result
  }
  return data as AgentData
}

const SAMPLE_TASKS: Task[] = [
  { title: 'Finalize onboarding flow wireframes', deadline: '2026-02-28', status: 'In Progress', project: 'Mobile App Redesign', description: 'Complete the final wireframe iterations for the new user onboarding flow, incorporating feedback from the last design review.', source: 'Notion', source_url: '#', priority: 'Critical', priority_reason: 'Deadline is today, blocks development sprint starting Monday' },
  { title: 'Design system token audit', deadline: '2026-03-01', status: 'To Do', project: 'Design System v3', description: 'Review all color, spacing, and typography tokens for consistency across platforms.', source: 'Notion', source_url: '#', priority: 'High', priority_reason: 'Due tomorrow, required before component library update' },
  { title: 'Reply to client feedback on dashboard mockups', deadline: '2026-02-28', status: 'To Do', project: 'Analytics Dashboard', description: 'Client sent detailed feedback via email on the dashboard layout and data visualization approach.', source: 'Gmail', source_url: '#', priority: 'Critical', priority_reason: 'Client waiting for response, overdue' },
  { title: 'Create icon set for settings module', deadline: '2026-03-03', status: 'To Do', project: 'Mobile App Redesign', description: 'Design 24 custom icons for the settings and preferences sections.', source: 'Notion', source_url: '#', priority: 'Medium', priority_reason: 'Due this week, not blocking other work' },
  { title: 'Review PR #142 design implementation', deadline: '2026-03-05', status: 'In Review', project: 'Design System v3', description: 'Check developer implementation of new button variants against Figma specs.', source: 'Gmail', source_url: '#', priority: 'Low', priority_reason: 'Due next week, dev team can proceed with other tasks' },
]

const SAMPLE_SUMMARY: Summary = { total_tasks: 5, critical_count: 2, high_count: 1, medium_count: 1, low_count: 1, overdue_count: 1, due_today_count: 2 }

const PRIORITY_LEVELS = ['Critical', 'High', 'Medium', 'Low'] as const

function getPriorityClasses(priority: string): string {
  const p = priority?.toLowerCase() ?? ''
  if (p === 'critical') return 'bg-red-600 text-white'
  if (p === 'high') return 'bg-blue-600 text-white'
  if (p === 'medium') return 'bg-yellow-400 text-black'
  return 'bg-gray-200 text-black'
}

function getPriorityBorderClass(priority: string): string {
  const p = priority?.toLowerCase() ?? ''
  if (p === 'critical') return 'border-t-4 border-t-red-600'
  if (p === 'high') return 'border-t-4 border-t-blue-600'
  if (p === 'medium') return 'border-t-4 border-t-yellow-400'
  return 'border-t-4 border-t-gray-300'
}

function SourceIcon({ source }: { source: string }) {
  const s = source?.toLowerCase() ?? ''
  if (s.includes('notion')) return <SiNotion className="w-3.5 h-3.5" />
  if (s.includes('gmail') || s.includes('email')) return <SiGmail className="w-3.5 h-3.5 text-red-500" />
  return <span className="w-3.5 h-3.5 bg-muted inline-block" />
}

export default function DashboardSection() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [summary, setSummary] = useState<Summary | null>(null)
  const [syncStatus, setSyncStatus] = useState<SyncStatus | null>(null)
  const [agentMessage, setAgentMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [showSample, setShowSample] = useState(false)
  const [filterProject, setFilterProject] = useState('all')
  const [filterSource, setFilterSource] = useState('all')
  const [filterPriority, setFilterPriority] = useState('all')
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  const displayTasks = showSample && tasks.length === 0 ? SAMPLE_TASKS : tasks
  const displaySummary = showSample && !summary ? SAMPLE_SUMMARY : summary

  const filteredTasks = displayTasks.filter((t) => {
    if (filterProject !== 'all' && t.project !== filterProject) return false
    if (filterSource !== 'all' && !t.source?.toLowerCase().includes(filterSource)) return false
    if (filterPriority !== 'all' && t.priority?.toLowerCase() !== filterPriority) return false
    return true
  })

  const projects = Array.from(new Set(displayTasks.map((t) => t.project).filter(Boolean)))

  const handleSync = async () => {
    setLoading(true)
    setError('')
    setSuccessMsg('')
    setActiveAgentId(MANAGER_AGENT_ID)
    try {
      const result = await callAIAgent(
        'Sync and collect all design tasks from Notion and Gmail, prioritize them by deadline and project context, and return the complete prioritized task list.',
        MANAGER_AGENT_ID
      )
      const data = parseAgentResponse(result)
      if (data) {
        if (Array.isArray(data.prioritized_tasks)) setTasks(data.prioritized_tasks)
        if (data.summary) setSummary(data.summary)
        if (data.sync_status) setSyncStatus(data.sync_status)
        if (data.message) setAgentMessage(data.message)
        setSuccessMsg('Tasks synced and prioritized')
      } else {
        setError(result?.error ?? 'Failed to parse agent response')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sync failed')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }

  const tasksByPriority = (priority: string) => filteredTasks.filter((t) => t.priority?.toLowerCase() === priority.toLowerCase())

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="border-b-2 border-foreground px-8 py-5 flex items-center justify-between bg-background">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Task Dashboard</h2>
          <p className="text-sm text-muted-foreground mt-0.5">Synced from Notion and Gmail</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Switch id="sample-toggle" checked={showSample} onCheckedChange={setShowSample} />
            <Label htmlFor="sample-toggle" className="text-xs font-medium">Sample Data</Label>
          </div>
          <Button onClick={handleSync} disabled={loading} className="border-2 border-foreground font-bold px-6">
            {loading ? (
              <><HiOutlineArrowPath className="w-4 h-4 mr-2 animate-spin" /> Collecting from Notion and Gmail...</>
            ) : (
              <><HiOutlineArrowPath className="w-4 h-4 mr-2" /> Sync &amp; Prioritize Tasks</>
            )}
          </Button>
        </div>
      </div>

      {/* Status Messages */}
      {successMsg && (
        <div className="mx-8 mt-4 border-2 border-foreground bg-green-50 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HiOutlineCheckCircle className="w-5 h-5 text-green-700" />
            <span className="text-sm font-medium text-green-800">{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg('')} className="text-green-700 hover:text-green-900"><HiOutlineXMark className="w-4 h-4" /></button>
        </div>
      )}
      {error && (
        <div className="mx-8 mt-4 border-2 border-red-600 bg-red-50 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HiOutlineExclamationTriangle className="w-5 h-5 text-red-600" />
            <span className="text-sm font-medium text-red-800">{error}</span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleSync} className="text-xs border-red-600 text-red-700">Retry</Button>
            <button onClick={() => setError('')} className="text-red-600 hover:text-red-900"><HiOutlineXMark className="w-4 h-4" /></button>
          </div>
        </div>
      )}

      {/* Sync Status Bar */}
      {syncStatus && (
        <div className="mx-8 mt-4 border-2 border-foreground px-4 py-2 flex items-center gap-6 text-xs font-medium bg-muted">
          <span>Notion: <span className="font-bold">{syncStatus.notion_status ?? 'N/A'}</span></span>
          <span>Gmail: <span className="font-bold">{syncStatus.gmail_status ?? 'N/A'}</span></span>
          <span>Prioritization: <span className="font-bold">{syncStatus.prioritization_status ?? 'N/A'}</span></span>
        </div>
      )}

      <ScrollArea className="flex-1">
        <div className="px-8 py-6 space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-4 gap-4">
            <div className="border-2 border-foreground p-4 bg-background">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Total Tasks</p>
              <p className="text-3xl font-bold mt-1">{displaySummary?.total_tasks ?? 0}</p>
            </div>
            <div className="border-2 border-foreground p-4 bg-background">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Due Today</p>
              <p className="text-3xl font-bold mt-1 text-secondary">{displaySummary?.due_today_count ?? 0}</p>
            </div>
            <div className="border-2 border-foreground p-4 bg-red-50">
              <p className="text-[10px] font-bold uppercase tracking-widest text-red-600">Overdue</p>
              <p className="text-3xl font-bold mt-1 text-red-600">{displaySummary?.overdue_count ?? 0}</p>
            </div>
            <div className="border-2 border-foreground p-4 bg-background">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Completed</p>
              <p className="text-3xl font-bold mt-1">--</p>
              <p className="text-[10px] text-muted-foreground">This week</p>
            </div>
          </div>

          {/* Priority Breakdown */}
          {displaySummary && (
            <div className="border-2 border-foreground p-4 bg-background">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3">Priority Breakdown</p>
              <div className="flex items-center gap-6 text-sm font-medium">
                <span className="flex items-center gap-2"><span className="w-3 h-3 bg-red-600 inline-block" /> Critical: {displaySummary.critical_count ?? 0}</span>
                <span className="flex items-center gap-2"><span className="w-3 h-3 bg-blue-600 inline-block" /> High: {displaySummary.high_count ?? 0}</span>
                <span className="flex items-center gap-2"><span className="w-3 h-3 bg-yellow-400 inline-block" /> Medium: {displaySummary.medium_count ?? 0}</span>
                <span className="flex items-center gap-2"><span className="w-3 h-3 bg-gray-300 inline-block" /> Low: {displaySummary.low_count ?? 0}</span>
              </div>
            </div>
          )}

          {/* Agent Message */}
          {agentMessage && (
            <div className="border-2 border-foreground p-4 bg-muted">
              <p className="text-sm">{agentMessage}</p>
            </div>
          )}

          {/* Filter Bar */}
          <div className="flex items-center gap-3 border-2 border-foreground p-3 bg-muted">
            <HiOutlineFunnel className="w-4 h-4 text-muted-foreground" />
            <Select value={filterProject} onValueChange={setFilterProject}>
              <SelectTrigger className="w-44 h-8 text-xs border-2 border-foreground bg-background"><SelectValue placeholder="Project" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Projects</SelectItem>
                {projects.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filterSource} onValueChange={setFilterSource}>
              <SelectTrigger className="w-36 h-8 text-xs border-2 border-foreground bg-background"><SelectValue placeholder="Source" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sources</SelectItem>
                <SelectItem value="notion">Notion</SelectItem>
                <SelectItem value="gmail">Gmail</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterPriority} onValueChange={setFilterPriority}>
              <SelectTrigger className="w-36 h-8 text-xs border-2 border-foreground bg-background"><SelectValue placeholder="Priority" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priorities</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
            {(filterProject !== 'all' || filterSource !== 'all' || filterPriority !== 'all') && (
              <Button variant="outline" size="sm" className="text-xs border-2 border-foreground h-8" onClick={() => { setFilterProject('all'); setFilterSource('all'); setFilterPriority('all') }}>Clear</Button>
            )}
          </div>

          {/* Kanban Columns */}
          {displayTasks.length === 0 && !loading ? (
            <div className="border-2 border-dashed border-muted-foreground p-12 text-center">
              <HiOutlineClock className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
              <p className="text-lg font-bold mb-1">No tasks yet</p>
              <p className="text-sm text-muted-foreground">Click "Sync &amp; Prioritize Tasks" to collect tasks from Notion and Gmail.</p>
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-4">
              {PRIORITY_LEVELS.map((level) => {
                const columnTasks = tasksByPriority(level)
                return (
                  <div key={level} className="space-y-3">
                    <div className="flex items-center justify-between border-b-2 border-foreground pb-2">
                      <div className="flex items-center gap-2">
                        <Badge className={`${getPriorityClasses(level)} text-[10px] font-bold uppercase tracking-wider border-0`}>{level}</Badge>
                      </div>
                      <span className="text-xs font-bold text-muted-foreground">{columnTasks.length}</span>
                    </div>
                    {columnTasks.length === 0 ? (
                      <div className="border-2 border-dashed border-gray-300 p-4 text-center">
                        <p className="text-xs text-muted-foreground">No tasks</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {columnTasks.map((task, idx) => (
                          <button key={idx} onClick={() => setSelectedTask(task)} className={`w-full text-left border-2 border-foreground p-3 bg-background hover:bg-muted transition-colors ${getPriorityBorderClass(task.priority)}`}>
                            <p className="text-sm font-bold leading-snug mb-2">{task.title ?? 'Untitled'}</p>
                            <div className="flex items-center gap-2 mb-2">
                              <SourceIcon source={task.source} />
                              <span className="text-[10px] text-muted-foreground font-medium">{task.source ?? 'Unknown'}</span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-mono text-muted-foreground">{task.deadline ?? 'No deadline'}</span>
                              {task.project && <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-foreground font-medium">{task.project}</Badge>}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {/* Active Agent Indicator */}
          {activeAgentId && (
            <div className="border-2 border-foreground p-3 bg-yellow-50 flex items-center gap-2">
              <div className="w-2 h-2 bg-primary animate-pulse" />
              <span className="text-xs font-medium">Agent active: Task Orchestrator Manager</span>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Task Detail Slide-in Panel */}
      {selectedTask && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/20" onClick={() => setSelectedTask(null)} />
          <div className="relative w-full max-w-md bg-background border-l-2 border-foreground h-full overflow-y-auto">
            <div className="p-6 space-y-5">
              <div className="flex items-start justify-between">
                <Badge className={`${getPriorityClasses(selectedTask.priority)} text-xs font-bold uppercase tracking-wider border-0`}>{selectedTask.priority ?? 'Unknown'}</Badge>
                <button onClick={() => setSelectedTask(null)} className="p-1 hover:bg-muted"><HiOutlineXMark className="w-5 h-5" /></button>
              </div>
              <h3 className="text-xl font-bold leading-snug">{selectedTask.title ?? 'Untitled'}</h3>

              <div className="space-y-3">
                <div className="border-2 border-foreground p-3">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Deadline</p>
                  <p className="text-sm font-mono font-bold">{selectedTask.deadline ?? 'No deadline'}</p>
                </div>
                <div className="border-2 border-foreground p-3">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Status</p>
                  <p className="text-sm font-medium">{selectedTask.status ?? 'Unknown'}</p>
                </div>
                <div className="border-2 border-foreground p-3">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Project</p>
                  <p className="text-sm font-medium">{selectedTask.project ?? 'Unassigned'}</p>
                </div>
                <div className="border-2 border-foreground p-3">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Source</p>
                  <div className="flex items-center gap-2">
                    <SourceIcon source={selectedTask.source} />
                    <span className="text-sm font-medium">{selectedTask.source ?? 'Unknown'}</span>
                    {selectedTask.source_url && selectedTask.source_url !== '#' && (
                      <a href={selectedTask.source_url} target="_blank" rel="noopener noreferrer" className="text-secondary hover:underline"><HiOutlineArrowTopRightOnSquare className="w-4 h-4" /></a>
                    )}
                  </div>
                </div>
                <div className="border-2 border-foreground p-3">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Description</p>
                  <p className="text-sm leading-relaxed">{selectedTask.description ?? 'No description available.'}</p>
                </div>
                <div className="border-2 border-foreground p-3 bg-muted">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Priority Reason</p>
                  <p className="text-sm leading-relaxed">{selectedTask.priority_reason ?? 'No reason provided.'}</p>
                </div>
              </div>

              <Button variant="outline" className="w-full border-2 border-foreground font-bold" onClick={() => setSelectedTask(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
