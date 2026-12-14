import { describe, expect, it } from 'vitest'
import { nativeDocumentPreviewCss } from '../src/client/surfaces/ds-bot/appearance.ts'

describe('native document preview remap', () => {
  it('retargets the document theme to the host Files container', () => {
    expect(nativeDocumentPreviewCss).toContain('.dsb-pv-md h1')
    expect(nativeDocumentPreviewCss).not.toContain('[data-document-markdown]')
  })
  it("leaves the fence chip's reserved padding to the host", () => {
    expect(nativeDocumentPreviewCss).toContain('.dsb-pv-md pre')
    expect(nativeDocumentPreviewCss).not.toContain('padding: 1em 20px')
    expect(nativeDocumentPreviewCss).toMatch(/\.dsb-pv-md pre \{[^}]*overflow-x: auto/)
  })
})
