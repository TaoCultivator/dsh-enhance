// @vitest-environment jsdom
/**
 * Unit tests for relocating footer actions into the top panel row.
 */
import { describe, expect, it } from 'vitest'
import {
  DUPLICATE_ATTRIBUTE, ENTRIES_ATTRIBUTE, installSidebarTopRow,
} from '../src/client/sidebar-top-row.ts'

/** Build the sidebar shell with one panel entry and the given footer actions. */
function mountFooter(plugins: readonly string[]): HTMLElement {
  document.body.innerHTML = `<div class="sidebarCol"><div class="_root">
    <nav class="panelList">
      <div class="panelEntry">
        <button class="panelRow">
          <span class="panelGlyph"><span data-plugin="dsh-obsidian-tasks" data-slot-item=""></span></span>
        </button>
      </div>
    </nav>
    <div class="footArea"><div class="footerActions"><div data-slot="sidebar.footer.action" style="display:contents">${plugins.map(plugin =>
      `<div data-slot-item="" data-plugin="${plugin}" style="display:contents"></div>`).join('')}</div></div></div>
  </div></div>`
  return document.querySelector<HTMLElement>('.footerActions')!
}

describe('installSidebarTopRow', () => {
  it('hides footer actions whose plugin already has a panel entry', () => {
    const actions = mountFooter(['dsh-obsidian-tasks', 'ds-harness-remote'])
    const dispose = installSidebarTopRow(document)
    try {
      expect(actions.parentElement?.className).toBe('panelList')
      expect(actions.getAttribute(ENTRIES_ATTRIBUTE)).toBe('')
      const items = actions.querySelectorAll('[data-slot-item]')
      expect(items[0]?.hasAttribute(DUPLICATE_ATTRIBUTE)).toBe(true)
      expect(items[1]?.hasAttribute(DUPLICATE_ATTRIBUTE)).toBe(false)
    } finally {
      dispose()
    }
  })

  it('restores the container and its action visibility on dispose', () => {
    const actions = mountFooter(['dsh-obsidian-tasks'])
    const dispose = installSidebarTopRow(document)
    dispose()
    expect(actions.parentElement?.className).toBe('footArea')
    expect(actions.hasAttribute(ENTRIES_ATTRIBUTE)).toBe(false)
    expect(actions.querySelector('[data-slot-item]')?.hasAttribute(DUPLICATE_ATTRIBUTE)).toBe(false)
  })
})
