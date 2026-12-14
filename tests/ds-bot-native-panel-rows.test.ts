// @vitest-environment jsdom
import { expect, it, vi } from 'vitest'
import { hideNativePanelRows } from '../src/client/surfaces/ds-bot/native-panel-rows.ts'
import { registerNativeFooterPanels } from '../src/client/surfaces/ds-bot/native-footer-panels.ts'

interface Entry { id: string; key?: string; options?: { label?: string | (() => string) }; component?: unknown }

function slotFixture(panels: Entry[], mains: string[]) {
  const listeners = new Map<string, Set<() => void>>()
  const notify = (name: string) => listeners.get(name)?.forEach(listener => listener())
  return {
    entries: (name: string) => name === 'sidebar.panellist' ? panels : name === 'main' ? mains.map(key => ({ key })) : [],
    subscribe: (name: string, listener: () => void) => {
      const set = listeners.get(name) ?? new Set<() => void>()
      set.add(listener)
      listeners.set(name, set)
      return () => { set.delete(listener) }
    },
    notify,
    listeners,
  }
}

it('hides only the host rows of the footer-shortcut panels and restores them on unload', () => {
  const skills: Entry = { id: 'skills-manager', options: { label: () => 'Skills' }, component: () => null }
  const media: Entry = { id: 'media-desk', options: { label: () => 'Media Desk' }, component: () => null }
  const artifact: Entry = { id: 'open-artifact', options: { label: 'Open Artifact' }, component: () => null }
  const slots = slotFixture([skills, media, artifact], ['skills-manager', 'media-desk', 'open-artifact'])
  const cleanups: (() => void)[] = []
  const ctx = { effect: (mount: () => () => void) => { cleanups.push(mount()) }, slots } as any

  hideNativePanelRows(ctx, document)
  const tag = document.head.querySelector<HTMLStyleElement>('style[data-plugin-css="dsh-enhance/ds-bot-panel-rows.css"]')!
  expect(tag).not.toBeNull()
  expect(tag.textContent).toContain('button.bt-row[aria-label="Skills"]:not([data-bot-id]) { display: none; }')
  expect(tag.textContent).toContain('button.bt-row[aria-label="Media Desk"]:not([data-bot-id]) { display: none; }')
  expect(tag.textContent).not.toContain('Open Artifact')

  // A language switch relabels the host rows; the sheet follows the registry.
  media.options = { label: () => '自媒体工作台' }
  slots.notify('sidebar.panellist')
  expect(tag.textContent).toContain('button.bt-row[aria-label="自媒体工作台"]:not([data-bot-id]) { display: none; }')
  expect(tag.textContent).not.toContain('Media Desk')

  for (const dispose of cleanups.reverse()) dispose()
  expect(document.head.querySelector('style[data-plugin-css="dsh-enhance/ds-bot-panel-rows.css"]')).toBeNull()
  expect(slots.listeners.get('sidebar.panellist')?.size).toBe(0)
})

it('adds a footer icon shortcut for Media Desk beside the other panels', () => {
  const mediaIcon = () => null
  const slots = slotFixture([
    { id: 'skills-manager', options: { label: () => 'Skills' }, component: () => null },
    { id: 'media-desk', options: { label: () => 'Media Desk' }, component: mediaIcon },
  ], ['skills-manager', 'media-desk'])
  const registered: { options: any; component: any }[] = []
  const react = {
    createElement: (type: unknown, props: Record<string, unknown> | null, ...children: unknown[]) => ({ type, props, children }),
    useState: (value: number) => [value, vi.fn()],
    useEffect: (mount: () => () => void) => { mount() },
  }
  registerNativeFooterPanels({
    effect: () => {}, slots, get: () => react,
    slot: (options: any, component: any) => { registered.push({ options, component }) },
  } as any, document)

  expect(registered).toHaveLength(1)
  const tree: any = registered[0].component({})
  const buttons = tree.children.flat().filter((node: any) => node?.props?.['data-ds-bot-enhance-media-desk'] !== undefined)
  expect(buttons).toHaveLength(1)
  expect(buttons[0].props['aria-label']).toBe('Media Desk')
  expect(buttons[0].props.title).toBe('Media Desk')
  expect(buttons[0].children[0].children[0].children[0].type).toBe(mediaIcon)
  expect(buttons[0].children[0].children[0].children[0].props).toEqual({ size: 16 })
})
