import type { NativePluginContext, SlotEntry } from './native-footer-panels.ts'

const panelList = 'sidebar.panellist'

/**
 * Panels whose host-drawn sidebar row is hidden: each keeps a footer shortcut
 * that opens the same panel, so the row would only repeat it.
 */
const hiddenRows = ['skills-manager', 'media-desk'] as const

/** The label the host prints on a plugin row, so the selector matches its `aria-label`. */
function rowLabel(entry: SlotEntry): string {
  const label = entry.options?.label ?? entry.meta?.label
  const value = typeof label === 'function' ? label() : label
  if (value != null && String(value).trim() !== '') return String(value)
  return entry.id ?? entry.key ?? ''
}

function cssString(value: string): string | undefined {
  if (/[\u0000-\u001f\u007f]/.test(value)) return undefined
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`
}

/**
 * Hide the host's top sidebar rows for the panels this plugin moves to the footer.
 *
 * The rows stay mounted, so the footer shortcut still opens the panel through
 * the host's own row. Only this plugin's own stylesheet changes; nothing else
 * is read or rewritten.
 * @param ctx - the native window plugin context.
 * @param doc - the window document.
 */
export function hideNativePanelRows(ctx: NativePluginContext, doc: Document): void {
  const slots = ctx.slots
  if (!slots) return
  const tag = doc.createElement('style')
  tag.dataset.plugin = 'dsh-enhance'
  tag.dataset.pluginCss = 'dsh-enhance/ds-bot-panel-rows.css'
  const sync = (): void => {
    const entries = slots.entries(panelList)
    const rules: string[] = []
    for (const id of hiddenRows) {
      const entry = entries.find(candidate => candidate.id === id)
      const label = entry && rowLabel(entry)
      const value = label && cssString(label)
      // Conversation rows carry data-bot-id; a plugin row never does, so a chat
      // that happens to share the label stays visible.
      if (value) rules.push(`:is(.dsb-side, .bt-side) button.bt-row[aria-label=${value}]:not([data-bot-id]) { display: none; }`)
    }
    const css = rules.join('\n')
    if (tag.textContent !== css) tag.textContent = css
  }
  ctx.effect(() => {
    doc.head.appendChild(tag)
    const stop = slots.subscribe(panelList, sync)
    // The host labels rows in the active locale, so a language switch changes aria-label.
    const observer = new (doc.defaultView?.MutationObserver ?? MutationObserver)(sync)
    observer.observe(doc.documentElement, { attributes: true, attributeFilter: ['lang'] })
    sync()
    return () => { stop(); observer.disconnect(); tag.remove() }
  })
}
