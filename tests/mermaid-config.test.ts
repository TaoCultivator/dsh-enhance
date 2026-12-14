import { describe, expect, it } from 'vitest'
import { MERMAID_FONT_FAMILY, MERMAID_INIT } from '../src/client/mermaid-config.ts'

describe('Mermaid init options', () => {
  it('renders labels as SVG text so the exported image cannot clip them', () => {
    expect(MERMAID_INIT.htmlLabels).toBe(false)
    expect(MERMAID_INIT.flowchart.htmlLabels).toBe(false)
    expect(MERMAID_INIT.securityLevel).toBe('strict')
  })
  it('pins the diagram font so measurement and image rendering agree', () => {
    expect(MERMAID_INIT.fontFamily).toBe(MERMAID_FONT_FAMILY)
    expect(MERMAID_FONT_FAMILY).toContain('sans-serif')
  })
})
