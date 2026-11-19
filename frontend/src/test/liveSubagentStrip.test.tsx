import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import LiveSubagentStrip from '../features/live-sessions/LiveSubagentStrip'
import type { SubagentSessionItem } from '../features/live-sessions/subagentSessions'

const item = (overrides: Partial<SubagentSessionItem> & { id: string }): SubagentSessionItem => ({
  label: overrides.id,
  status: 'running',
  bucket: 'active',
  ...overrides,
})

const session = (id: string) => ({ processInstanceId: id } as unknown as SubagentSessionItem['session'])

const render1 = (items: SubagentSessionItem[]) => render(
  <LiveSubagentStrip items={items} onFocus={vi.fn()} onStop={vi.fn()} />,
)

describe('LiveSubagentStrip', () => {
  it('renders nothing when every child is history', () => {
    const { container } = render1([
      item({ id: 'done', bucket: 'completed', status: 'completed' }),
      item({ id: 'stopped', bucket: 'stopped', status: 'cancelled' }),
    ])
    expect(container).toBeEmptyDOMElement()
  })

  it('shows running children without a history footer', () => {
    render1([
      item({ id: 'live-one', label: '正在跑的子任务', session: session('p1') }),
      item({ id: 'old', bucket: 'completed', status: 'completed' }),
    ])
    expect(screen.getByText('正在跑的子任务')).toBeInTheDocument()
    expect(screen.getByText('运行中 · 1')).toBeInTheDocument()
    // Finished children live in the right-rail panel; the transcript header stays quiet.
    expect(screen.queryByText(/已收起/)).toBeNull()
    expect(screen.queryByText(/已完成 ·/)).toBeNull()
    expect(screen.queryByText('收起')).toBeNull()
  })

  it('keeps failures visible and expandable', () => {
    render1([
      item({ id: 'bad', label: '跑挂的任务', bucket: 'attention', status: 'failed', record: { error: 'boom' } as never }),
    ])
    expect(screen.getByText('执行失败 · 1（展开查看原因）')).toBeInTheDocument()
    expect(screen.getByText('跑挂的任务')).toBeInTheDocument()
  })

  it('still offers stop for a running child', () => {
    const onStop = vi.fn()
    render(
      <LiveSubagentStrip
        items={[item({ id: 'live', label: '可停止', session: session('p2') })]}
        onFocus={vi.fn()}
        onStop={onStop}
      />,
    )
    fireEvent.click(screen.getByLabelText('停止子助手：可停止'))
    expect(onStop).toHaveBeenCalledTimes(1)
  })
})