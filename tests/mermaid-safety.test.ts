import { describe, expect, it } from 'vitest'
import { isSafeFlowchart } from '../src/client/mermaid-safety.ts'

describe('Mermaid preview input', () => {
  const flow = 'flowchart TD\nA["项目方<br/>US$63,625"] --> B["认捐 HK$3,063,411"]\nC --> D'
  it('accepts the settled flowchart with Chinese, amounts, line break and separate branches', () => {
    expect(isSafeFlowchart(flow, false)).toBe(true)
  })
  it('keeps the source for streaming, oversize and other diagram types', () => {
    expect(isSafeFlowchart(flow, true)).toBe(false)
    expect(isSafeFlowchart(`flowchart TD\n${'a'.repeat(20001)}`, false)).toBe(false)
    expect(isSafeFlowchart('sequenceDiagram\nA->>B: hi', false)).toBe(false)
  })
  it.each(['%%{init: {"securityLevel":"loose"}}%%', 'A --> B; click A "https://example.com"', 'classDef a fill:red', '<img src=x>', 'A@{ img: "https://example.com/a.png" }'])('rejects active or custom content: %s', input => {
    expect(isSafeFlowchart(`${flow}\n${input}`, false)).toBe(false)
  })
})
