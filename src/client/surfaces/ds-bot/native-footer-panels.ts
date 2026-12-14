export interface SlotEntry {
  id?: string
  key?: string
  options?: { label?: string | (() => string) }
  meta?: { label?: string | (() => string) }
  component: unknown
}

interface NativeSlots {
  entries(name: string): readonly SlotEntry[]
  subscribe(name: string, callback: () => void): () => void
}
interface NativeReact {
  createElement(component: unknown, props: Record<string, unknown> | null, ...children: unknown[]): unknown
  useState(initial: number): [number, (next: (value: number) => number) => void]
  useEffect(mount: () => () => void, deps: readonly unknown[]): void
}

export interface NativePluginContext {
  effect(mount: () => () => void): unknown
  get?(service: 'react'): unknown
  slots?: NativeSlots
  slot?(options: { name: string; id: string; key?: string }, component: any): unknown
}

const panels = [
  { id: 'open-artifact', name: 'Open Artifact', icon: 'ds-open-artifact-icon', registeredIcon: false },
  { id: 'skills-manager', name: 'Skills Manager', icon: 'ds-footer-panel-icon', registeredIcon: true },
  { id: 'media-desk', name: 'Media Desk', icon: 'ds-footer-panel-icon', registeredIcon: true },
]
const panelList = 'sidebar.panellist'
const footer = 'sidebar.footer.action'
const main = 'main'

function labelOf(entry: SlotEntry, fallback: string): string {
  const label = entry.options?.label ?? entry.meta?.label
  return (typeof label === 'function' ? label() : label) || fallback
}

/** The footer owner exposes only `wide`. The paired native panel-list row owns navigation. */
export function registerNativeFooterPanels(ctx: NativePluginContext, doc: Document): void {
  const slots = ctx.slots
  const react = ctx.get?.('react') as NativeReact | undefined
  if (!slots || !react || !ctx.slot) return
  const { createElement: h, useEffect, useState } = react
  ctx.slot({ name: footer, id: 'dsh-enhance:native-panels' }, function NativePanelShortcuts() {
    const [, render] = useState(0)
    useEffect(() => {
      const update = () => render(version => version + 1)
      const stops = [main, panelList, footer].map(name => slots.subscribe(name, update))
      return () => stops.forEach(stop => stop())
    }, [])
    return h('span', { className: 'ds-native-footer-shortcuts' }, ...panels.flatMap(panel => {
      const entries = slots.entries(panelList)
      const registration = entries.find(entry => entry.id === panel.id)
      if (!registration || !slots.entries(main).some(entry => entry.key === panel.id) || slots.entries(footer).some(entry => entry.id === panel.id)) return []
      const label = labelOf(registration, panel.name)
      const duplicate = entries.some(entry => entry !== registration && labelOf(entry, entry.id ?? '') === label)
      if (duplicate) return []
      function open(event: { currentTarget: HTMLButtonElement }) {
        if (!slots?.entries(main).some(entry => entry.key === panel.id)) return
        const sidebar = event.currentTarget.closest('.bt-side, .dsb-side')
        const rows = [...(sidebar ?? doc).querySelectorAll<HTMLButtonElement>('.bt-list button.bt-row[aria-label], .dsb-side button.bt-row[aria-label]')]
          .filter(button => !button.disabled && button.getAttribute('aria-label') === label)
        if (rows.length === 1) rows[0]?.click()
      }
      const icon = panel.registeredIcon
        ? h(registration.component, { size: 16 }) : null
      return [h('button', { key: panel.id, type: 'button', className: 'bt-account', title: label, 'aria-label': label, onClick: open,
        [`data-ds-bot-enhance-${panel.id}`]: '' }, h('span', { className: 'bt-you', 'aria-hidden': true }, h('span', { className: panel.icon }, icon))) ]
    }))
  })
}
