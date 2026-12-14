import { describe, expect, it, vi } from 'vitest'
vi.mock('mermaid', () => ({ default: { initialize: vi.fn(), render: vi.fn() } }))
import { registerNativeMermaid } from '../src/client/surfaces/ds-bot/native-mermaid.ts'

describe('native Mermaid slot', () => {
  it('registers only the Mermaid fence and preserves host children while streaming', () => {
    let options: any
    let component: any
    const react = {
      Fragment: 'fragment', createElement: (type: unknown, props: unknown, ...children: unknown[]) => ({ type, props, children }),
      useRef: () => ({ current: null }), useState: (value: unknown) => [value, vi.fn()],
      useEffect: (effect: () => unknown) => effect(),
    }
    registerNativeMermaid({ effect: () => {}, get: () => react, slot: (o: any, c: any) => { options = o; component = c } })
    expect(options).toMatchObject({ name: 'conversation.chat.markdown.fence', key: 'mermaid' })
    const fallback = { hostCodeBlock: true }
    const result = component({ code: 'flowchart TD\nA-->B', streaming: true, children: fallback })
    expect(result.children[1]).toBe(fallback)
  })
  it('does nothing when the slot or React is unavailable on an older host', () => {
    expect(() => registerNativeMermaid({ effect: () => {} })).not.toThrow()
    const slot = vi.fn()
    registerNativeMermaid({ effect: () => {}, slot })
    expect(slot).not.toHaveBeenCalled()
  })
})
