'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { useScheduler, updateScheduleMessage, cronToHuman, getScheduleLogs, pauseSchedule, resumeSchedule } from '@/lib/scheduler'
import type { ExecutionLog } from '@/lib/scheduler'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { ScrollArea } from '@/components/ui/scroll-area'
import { HiOutlineArrowPath, HiOutlineCheckCircle, HiOutlineExclamationTriangle, HiOutlineXMark, HiOutlineBellAlert, HiOutlineClock, HiOutlineEnvelope } from 'react-icons/hi2'

const REMINDER_AGENT_ID = '69a2e75a67fffbc37f76507b'
const INITIAL_SCHEDULE_ID = '69a2e75f25d4d77f732f36c6'

function parseReminderResponse(result: any) {
  if (!result?.success || !result?.response) return null
  let data = result.response.result
  if (typeof data === 'string') {
    try { data = JSON.parse(data) } catch { return null }
  }
  if (data?.result && typeof data.result === 'object') {
    data = data.result
  }
  return data
}

export default function SettingsSection() {
  const [scheduleId, setScheduleId] = useState(INITIAL_SCHEDULE_ID)
  const [recipientEmail, setRecipientEmail] = useState('')
  const [savedEmail, setSavedEmail] = useState('')
  const [savingEmail, setSavingEmail] = useState(false)
  const [emailSaveMsg, setEmailSaveMsg] = useState('')
  const [emailSaveError, setEmailSaveError] = useState('')
  const [testLoading, setTestLoading] = useState(false)
  const [testResult, setTestResult] = useState<any>(null)
  const [testError, setTestError] = useState('')
  const [logs, setLogs] = useState<ExecutionLog[]>([])
  const [logsLoading, setLogsLoading] = useState(false)
  const [toggleLoading, setToggleLoading] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  const { schedules, loading: schedLoading, fetchSchedules } = useScheduler()

  const currentSchedule = schedules.find((s) => s.id === scheduleId) ?? schedules[0]

  const loadSchedules = useCallback(async () => {
    await fetchSchedules()
  }, [fetchSchedules])

  useEffect(() => {
    loadSchedules()
  }, [loadSchedules])

  const loadLogs = useCallback(async () => {
    if (!scheduleId) return
    setLogsLoading(true)
    try {
      const result = await getScheduleLogs(scheduleId, { limit: 10 })
      if (result.success) {
        setLogs(Array.isArray(result.executions) ? result.executions : [])
      }
    } catch {
      // silent
    } finally {
      setLogsLoading(false)
    }
  }, [scheduleId])

  useEffect(() => {
    loadLogs()
  }, [loadLogs])

  // Sync scheduleId with fetched schedules
  useEffect(() => {
    if (schedules.length > 0) {
      const found = schedules.find((s) => s.id === scheduleId)
      if (!found && schedules[0]) {
        setScheduleId(schedules[0].id)
      }
    }
  }, [schedules, scheduleId])

  const handleSaveEmail = async () => {
    if (!recipientEmail.trim()) return
    setSavingEmail(true)
    setEmailSaveMsg('')
    setEmailSaveError('')
    try {
      const baseMsg = 'Check all upcoming task deadlines and send a daily reminder email with overdue and due-soon tasks'
      const result = await updateScheduleMessage(scheduleId, `${baseMsg}\n\nRecipient email: ${recipientEmail.trim()}`)
      if (result.success && result.newScheduleId) {
        setScheduleId(result.newScheduleId)
        setSavedEmail(recipientEmail.trim())
        setEmailSaveMsg('Recipient email saved successfully')
        await loadSchedules()
      } else {
        setEmailSaveError(result.error ?? 'Failed to save email')
      }
    } catch (err) {
      setEmailSaveError(err instanceof Error ? err.message : 'Failed to save email')
    } finally {
      setSavingEmail(false)
    }
  }

  const handleToggleSchedule = async () => {
    if (!currentSchedule) return
    if (!savedEmail && !currentSchedule.is_active) {
      setEmailSaveError('Please save a recipient email before activating the schedule')
      return
    }
    setToggleLoading(true)
    try {
      if (currentSchedule.is_active) {
        await pauseSchedule(currentSchedule.id)
      } else {
        await resumeSchedule(currentSchedule.id)
      }
      await loadSchedules()
    } catch {
      // handled by scheduler
    } finally {
      setToggleLoading(false)
    }
  }

  const handleTestReminder = async () => {
    setTestLoading(true)
    setTestResult(null)
    setTestError('')
    setActiveAgentId(REMINDER_AGENT_ID)
    try {
      const emailTarget = savedEmail || recipientEmail.trim() || 'test@example.com'
      const result = await callAIAgent(
        `Check all upcoming task deadlines and send a test reminder email to ${emailTarget}`,
        REMINDER_AGENT_ID
      )
      const data = parseReminderResponse(result)
      if (data) {
        setTestResult(data)
      } else {
        setTestError(result?.error ?? 'Failed to send test reminder')
      }
    } catch (err) {
      setTestError(err instanceof Error ? err.message : 'Test failed')
    } finally {
      setTestLoading(false)
      setActiveAgentId(null)
    }
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="border-b-2 border-foreground px-8 py-5 bg-background">
        <h2 className="text-2xl font-bold tracking-tight">Settings</h2>
        <p className="text-sm text-muted-foreground mt-0.5">Configure daily deadline reminders</p>
      </div>

      <ScrollArea className="flex-1">
        <div className="px-8 py-6 space-y-6 max-w-2xl">

          {/* Recipient Email Section */}
          <div className="border-2 border-foreground p-5 space-y-4 bg-background">
            <div className="flex items-center gap-2 mb-1">
              <HiOutlineEnvelope className="w-5 h-5" />
              <h3 className="text-base font-bold">Reminder Recipient</h3>
            </div>
            <p className="text-sm text-muted-foreground">Set the email address that will receive daily deadline reminders. Required before activating the schedule.</p>

            <div className="space-y-2">
              <Label htmlFor="recipient-email" className="text-xs font-bold uppercase tracking-widest">Email Address *</Label>
              <div className="flex gap-2">
                <Input
                  id="recipient-email"
                  type="email"
                  placeholder="designer@company.com"
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  className="border-2 border-foreground flex-1"
                />
                <Button onClick={handleSaveEmail} disabled={savingEmail || !recipientEmail.trim()} className="border-2 border-foreground font-bold px-6">
                  {savingEmail ? <HiOutlineArrowPath className="w-4 h-4 animate-spin" /> : 'Save'}
                </Button>
              </div>
            </div>

            {emailSaveMsg && (
              <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 border-2 border-green-600 p-2">
                <HiOutlineCheckCircle className="w-4 h-4" />
                <span>{emailSaveMsg}</span>
              </div>
            )}
            {emailSaveError && (
              <div className="flex items-center gap-2 text-sm text-red-700 bg-red-50 border-2 border-red-600 p-2">
                <HiOutlineExclamationTriangle className="w-4 h-4" />
                <span>{emailSaveError}</span>
                <button onClick={() => setEmailSaveError('')} className="ml-auto"><HiOutlineXMark className="w-4 h-4" /></button>
              </div>
            )}
            {savedEmail && (
              <div className="text-xs text-muted-foreground">Current recipient: <span className="font-bold font-mono">{savedEmail}</span></div>
            )}
          </div>

          {/* Schedule Management Section */}
          <div className="border-2 border-foreground p-5 space-y-4 bg-background">
            <div className="flex items-center gap-2 mb-1">
              <HiOutlineBellAlert className="w-5 h-5" />
              <h3 className="text-base font-bold">Schedule Management</h3>
            </div>

            {schedLoading && !currentSchedule ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <HiOutlineArrowPath className="w-4 h-4 animate-spin" />
                Loading schedule...
              </div>
            ) : (
              <div className="space-y-4">
                {/* Schedule Status */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="border-2 border-foreground p-3">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Status</p>
                    <Badge className={`${currentSchedule?.is_active ? 'bg-green-600 text-white' : 'bg-gray-300 text-black'} text-xs font-bold border-0`}>
                      {currentSchedule?.is_active ? 'Active' : 'Paused'}
                    </Badge>
                  </div>
                  <div className="border-2 border-foreground p-3">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Schedule</p>
                    <p className="text-sm font-medium">{currentSchedule?.cron_expression ? cronToHuman(currentSchedule.cron_expression) : 'Every day at 9:00'}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="border-2 border-foreground p-3">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Timezone</p>
                    <p className="text-sm font-medium">{currentSchedule?.timezone ?? 'America/New_York'}</p>
                  </div>
                  <div className="border-2 border-foreground p-3">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Next Run</p>
                    <p className="text-sm font-mono">{currentSchedule?.next_run_time ? new Date(currentSchedule.next_run_time).toLocaleString() : 'N/A'}</p>
                  </div>
                </div>

                {/* Toggle */}
                <div className="flex items-center justify-between border-2 border-foreground p-3">
                  <div>
                    <p className="text-sm font-bold">Daily Reminders</p>
                    <p className="text-xs text-muted-foreground">{currentSchedule?.is_active ? 'Schedule is running' : 'Schedule is paused'}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    {toggleLoading && <HiOutlineArrowPath className="w-4 h-4 animate-spin" />}
                    <Switch
                      checked={currentSchedule?.is_active ?? false}
                      onCheckedChange={handleToggleSchedule}
                      disabled={toggleLoading || (!savedEmail && !(currentSchedule?.is_active))}
                    />
                  </div>
                </div>
                {!savedEmail && !(currentSchedule?.is_active) && (
                  <p className="text-xs text-red-600 font-medium">Save a recipient email above to enable schedule activation.</p>
                )}
              </div>
            )}
          </div>

          {/* Test Reminder Section */}
          <div className="border-2 border-foreground p-5 space-y-4 bg-background">
            <div className="flex items-center gap-2 mb-1">
              <HiOutlineClock className="w-5 h-5" />
              <h3 className="text-base font-bold">Test Reminder</h3>
            </div>
            <p className="text-sm text-muted-foreground">Send a test reminder email to verify the agent is working correctly.</p>
            <Button onClick={handleTestReminder} disabled={testLoading} variant="outline" className="border-2 border-foreground font-bold">
              {testLoading ? (
                <><HiOutlineArrowPath className="w-4 h-4 mr-2 animate-spin" /> Sending test...</>
              ) : (
                'Send Test Reminder'
              )}
            </Button>

            {testError && (
              <div className="flex items-center gap-2 text-sm text-red-700 bg-red-50 border-2 border-red-600 p-2">
                <HiOutlineExclamationTriangle className="w-4 h-4" />
                <span>{testError}</span>
              </div>
            )}

            {testResult && (
              <div className="border-2 border-foreground p-4 bg-muted space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Test Result</p>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <span className="text-muted-foreground">Sent:</span>
                  <span className="font-medium">{testResult.reminder_sent ? 'Yes' : 'No'}</span>
                  <span className="text-muted-foreground">Recipient:</span>
                  <span className="font-mono text-xs">{testResult.recipient_email ?? 'N/A'}</span>
                  <span className="text-muted-foreground">Subject:</span>
                  <span className="font-medium">{testResult.email_subject ?? 'N/A'}</span>
                </div>
                {testResult.tasks_included && (
                  <div className="mt-2 pt-2 border-t-2 border-foreground">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Tasks Included</p>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <span>Overdue: <strong>{testResult.tasks_included?.overdue ?? 0}</strong></span>
                      <span>Due Today: <strong>{testResult.tasks_included?.due_today ?? 0}</strong></span>
                      <span>Tomorrow: <strong>{testResult.tasks_included?.due_tomorrow ?? 0}</strong></span>
                      <span>This Week: <strong>{testResult.tasks_included?.due_this_week ?? 0}</strong></span>
                      <span>Total: <strong>{testResult.tasks_included?.total ?? 0}</strong></span>
                    </div>
                  </div>
                )}
                {testResult.message && (
                  <div className="mt-2 pt-2 border-t-2 border-foreground">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Message</p>
                    <p className="text-sm">{testResult.message}</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Execution Logs Section */}
          <div className="border-2 border-foreground p-5 space-y-4 bg-background">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Run History</h3>
              <Button variant="outline" size="sm" onClick={loadLogs} disabled={logsLoading} className="border-2 border-foreground text-xs">
                {logsLoading ? <HiOutlineArrowPath className="w-3 h-3 animate-spin" /> : 'Refresh'}
              </Button>
            </div>

            {logs.length === 0 ? (
              <div className="border-2 border-dashed border-muted-foreground p-6 text-center">
                <p className="text-sm text-muted-foreground">No execution logs found.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {logs.map((log) => (
                  <div key={log.id} className="border-2 border-foreground p-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-2 h-2 ${log.success ? 'bg-green-600' : 'bg-red-600'}`} />
                      <div>
                        <p className="text-xs font-mono">{log.executed_at ? new Date(log.executed_at).toLocaleString() : 'Unknown time'}</p>
                        {log.error_message && <p className="text-xs text-red-600 mt-0.5">{log.error_message}</p>}
                      </div>
                    </div>
                    <Badge variant="outline" className={`text-[10px] border-2 font-bold ${log.success ? 'border-green-600 text-green-700' : 'border-red-600 text-red-700'}`}>
                      {log.success ? 'Success' : 'Failed'}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Active Agent Indicator */}
          {activeAgentId && (
            <div className="border-2 border-foreground p-3 bg-yellow-50 flex items-center gap-2">
              <div className="w-2 h-2 bg-primary animate-pulse" />
              <span className="text-xs font-medium">Agent active: Deadline Reminder Agent</span>
            </div>
          )}

        </div>
      </ScrollArea>
    </div>
  )
}
