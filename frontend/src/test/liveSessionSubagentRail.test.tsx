import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import LiveSessionFeatures from '../features/live-sessions/LiveSessionFeatures'
import type { SubagentSessionItem } from '../features/live-sessions/subagentSessions'

const session = (id: string) => ({ processInstanceId: id } as unknown as SubagentSessionItem['session'])

const baseProps = {
  features: { 'subagent-workflow': { conversations: { items: [] }, workflows: { items: [] } } },
  status: 'running' as const,
  onFileOpen: vi.fn(),
  onOpenBtw: vi.fn(),
  onCloseBtw: vi.fn(),
  onBtwSubmit: vi.fn(),
  onBtwAbort: vi.fn(),
  onBtwRefreshParent: vi.fn(),
  onOpenWorkflow: vi.fn(),
  onCompact: vi.fn(),
  onClear: vi.fn(),
  onReload: vi.fn(),
  onAbort: vi.fn(),
  onSendPrompt: vi.fn(),
}

const item = (overrides: Partial<SubagentSessionItem> & { id: string }): SubagentSessionItem => ({
  label: overrides.id,
  status: 'running',
  bucket: 'active',
  ...overrides,
})

describe('LiveSessionFeatures subagent rail', () => {
  it('lists live child tasks and exposes stop, since the transcript no longer shows them', () => {
    const onOpenSubagent = vi.fn()
    const onStopSubagent = vi.fn()
    render(
      <LiveSessionFeatures
        {...baseProps}
        subagentItems={[item({ id: 'a', label: '正在跑的子任务', session: session('p1') })]}
        onOpenSubagent={onOpenSubagent}
        onStopSubagent={onStopSubagent}
      />,
    )
    expect(screen.getByText('正在跑的子任务')).toBeInTheDocument()
    expect(screen.getByText('运行中')).toBeInTheDocument()

    fireEvent.click(screen.getByText('正在跑的子任务'))
    expect(onOpenSubagent).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }))

    fireEvent.click(screen.getByText('停止'))
    expect(onStopSubagent).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }))
  })

  it('asks for a second click before stopping and shows progress', () => {
    const onStopSubagent = vi.fn()
    const { rerender } = render(
      <LiveSessionFeatures
        {...baseProps}
        subagentItems={[item({ id: 'a', label: '要停的任务', session: session('p9') })]}
        onStopSubagent={onStopSubagent}
        confirmStopSubagentId="p9"
      />,
    )
    expect(screen.getByText('确认停止（再点一次）')).toBeInTheDocument()

    rerender(
      <LiveSessionFeatures
        {...baseProps}
        subagentItems={[item({ id: 'a', label: '要停的任务', session: session('p9') })]}
        onStopSubagent={onStopSubagent}
        stoppingSubagentIds={['p9']}
      />,
    )
    expect(screen.getByText('正在停止')).toBeInTheDocument()
    expect(screen.getByText('正在停止').closest('button')).toBeDisabled()
  })

  it('does not offer stop for a finished child', () => {
    render(
      <LiveSessionFeatures
        {...baseProps}
        subagentItems={[
          item({ id: 'done', label: '已完成的子任务', bucket: 'completed', status: 'completed' }),
        ]}
        onOpenSubagent={vi.fn()}
        onStopSubagent={vi.fn()}
      />,
    )
    expect(screen.getByText('已完成')).toBeInTheDocument()
    expect(screen.queryByText('停止')).toBeNull()
  })
})