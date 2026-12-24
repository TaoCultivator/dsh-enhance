// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  installSidebarToolbar: vi.fn(() => () => {}),
  installPanelActions: vi.fn(() => () => {}),
}))

vi.mock('../src/client/surfaces/ds-bot/sidebar-toolbar.ts', () => ({
  installSidebarToolbar: mocks.installSidebarToolbar,
}))
vi.mock('../src/client/surfaces/ds-bot/panel-actions.ts', () => ({
  installPanelActions: mocks.installPanelActions,
}))

import { apply } from '../src/client/ds-bot.ts'
import { css as dsBotChrome, nativeCss } from '../src/client/surfaces/ds-bot/chrome.ts'

const cleanups: (() => void)[] = []
const ctx = { effect: (mount: () => () => void) => { cleanups.push(mount()) } }

function mountDom(): void {
  document.head.innerHTML = `<style>${dsBotChrome}</style>`
  document.documentElement.setAttribute('data-windows-titlebar', '')
  document.body.innerHTML = `
    <div class="bt-leftcol" id="left" data-left="open">
      <div class="bt-side">
        <div class="bt-side-top" id="top">
          <button class="bt-round" id="search"><svg id="search-icon"></svg></button>
          <span class="bt-brand" id="brand">DS Bot</span>
        </div>
        <div class="bt-list" id="list"></div>
      </div>
    </div>
    <button class="bt-title-toggle" id="toggle">toggle</button>
    <button class="bt-side-collapse" id="collapse">collapse</button>
    <aside class="bt-panel" id="panel">
      <div class="bt-panel-view" id="panel-view">
        <div class="bt-drawer-top" id="panel-actions"><button class="bt-round" id="gear">gear</button></div>
      </div>
    </aside>`
}

function clearDom(): void {
  while (cleanups.length) cleanups.pop()!()
  document.head.replaceChildren()
  document.body.replaceChildren()
  document.documentElement.removeAttribute('data-ds-enhance-mac')
  document.documentElement.removeAttribute('data-windows-titlebar')
  vi.restoreAllMocks()
  mocks.installSidebarToolbar.mockClear()
  mocks.installPanelActions.mockClear()
}

afterEach(clearDom)

describe('DS Bot chrome on Windows', () => {
  it('keeps the host sidebar header, brand, toggle and detail actions untouched', () => {
    mountDom()
    const top = getComputedStyle(document.querySelector<HTMLElement>('#top')!)
    const brand = getComputedStyle(document.querySelector<HTMLElement>('#brand')!)
    const toggle = getComputedStyle(document.querySelector<HTMLElement>('#toggle')!)
    const collapse = getComputedStyle(document.querySelector<HTMLElement>('#collapse')!)
    const left = getComputedStyle(document.querySelector<HTMLElement>('#left')!)
    const view = getComputedStyle(document.querySelector<HTMLElement>('#panel-view')!)
    const row = getComputedStyle(document.querySelector<HTMLElement>('#panel-actions')!)

    expect(top.flexWrap).not.toBe('wrap')
    expect(brand.display).not.toBe('none')
    expect(toggle.display).not.toBe('none')
    expect(collapse.display).not.toBe('none')
    expect(left.paddingTop).not.toBe('5px')
    expect(left.getPropertyValue('-webkit-app-region')).not.toBe('drag')
    expect(view.paddingTop).not.toBe('49px')
    expect(row.position).not.toBe('absolute')
  })

  it('still applies the caption-band rules on macOS', () => {
    mountDom()
    document.documentElement.setAttribute('data-ds-enhance-mac', '')
    const top = getComputedStyle(document.querySelector<HTMLElement>('#top')!)
    const brand = getComputedStyle(document.querySelector<HTMLElement>('#brand')!)
    const toggle = getComputedStyle(document.querySelector<HTMLElement>('#toggle')!)
    const left = getComputedStyle(document.querySelector<HTMLElement>('#left')!)
    const row = getComputedStyle(document.querySelector<HTMLElement>('#panel-actions')!)

    expect(top.flexWrap).toBe('wrap')
    expect(brand.display).toBe('none')
    expect(toggle.display).toBe('none')
    expect(left.paddingTop).toBe('5px')
    expect(row.position).toBe('absolute')
  })

  it('ships every caption-band selector behind the macOS marker', () => {
    const gated = [
      'html[data-ds-enhance-mac] .bt-leftcol:not([data-left="rail"]) {',
      'html[data-ds-enhance-mac] .bt-leftcol .bt-side-top {',
      'html[data-ds-enhance-mac][data-windows-titlebar] .bt-leftcol .bt-side-top {',
      'html[data-ds-enhance-mac] .bt-leftcol .bt-side-top button {',
      'html[data-ds-enhance-mac] .bt-leftcol .bt-side-top .bt-round svg {',
      'html[data-ds-enhance-mac] :is(.bt-pane, .bt-panel) .bt-drawer-top:not(:popover-open) {',
      'html[data-ds-enhance-mac] .bt-panel-view:has(> .bt-drawer-top) {',
      'html[data-ds-enhance-mac] .bt-panel:has(> .bt-ptabs) > .bt-panel-view:has(> .bt-drawer-top) {',
      'html[data-ds-enhance-mac] .bt-panel:has(> .bt-ptabs) > .bt-panel-view > .bt-drawer-top:not(:popover-open) {',
      'html[data-ds-enhance-mac] .bt-leftcol:is([data-left="open"], [data-left="drawer"]) {',
      'html[data-ds-enhance-mac] .bt-leftcol[data-left="rail"] {',
      'html[data-ds-enhance-mac][data-windows-titlebar] .bt-leftcol {',
      'html[data-ds-enhance-mac][data-windows-titlebar] .bt-leftcol > .bt-side > .bt-list,',
      'html[data-ds-enhance-mac][data-windows-titlebar] .bt-leftcol :is(button, a, input, textarea, select,',
      'html[data-ds-enhance-mac][data-windows-titlebar] .bt-leftcol-grip {',
      'html[data-ds-enhance-mac][data-windows-titlebar] body:has(> .bt-menu) .bt-leftcol {',
      'html[data-ds-enhance-mac] .bt-title-toggle,',
      'html[data-ds-enhance-mac] .bt-side-collapse,',
      'html[data-ds-enhance-mac] button[data-sidebar-toggle],',
      'html[data-ds-enhance-mac] button[data-sidebar-opener] {',
      'html[data-ds-enhance-mac] .bt-side-top .bt-brand {',
    ]
    for (const selector of gated) expect(dsBotChrome).toContain(selector)

    const bareLines = dsBotChrome.split('\n')
    for (const line of [
      '.bt-leftcol:not([data-left="rail"]) {',
      '.bt-leftcol .bt-side-top {',
      '.bt-leftcol .bt-side-top button {',
      '.bt-leftcol .bt-side-top .bt-round svg {',
      '.bt-leftcol:is([data-left="open"], [data-left="drawer"]) {',
      '.bt-leftcol[data-left="rail"] {',
      '.bt-title-toggle,',
      '.bt-side-collapse,',
      'button[data-sidebar-toggle],',
      'button[data-sidebar-opener] {',
      '.bt-side-top .bt-brand {',
    ]) {
      expect(bareLines).not.toContain(line)
    }
    expect(dsBotChrome).not.toMatch(/(^|\n)html\[data-windows-titlebar\] \.bt-leftcol \{/)
    expect(dsBotChrome).not.toMatch(/(^|\n)html\[data-windows-titlebar\] body:has\(> \.bt-menu\) \.bt-leftcol \{/)
    expect(dsBotChrome).not.toMatch(/(^|\n)html\[data-windows-titlebar\] \.bt-leftcol \.bt-side-top \{/)
    expect(dsBotChrome).not.toMatch(/(^|\n):is\(\.bt-pane, \.bt-panel\) \.bt-drawer-top:not\(:popover-open\) \{/)
    expect(dsBotChrome).not.toMatch(/(^|\n)\.bt-panel-view:has\(> \.bt-drawer-top\) \{/)

    // The standalone DS Bot entry ships the same gated rules (legacy chrome off).
    for (const selector of [
      'html[data-ds-enhance-mac] .bt-leftcol .bt-side-top {',
      'html[data-ds-enhance-mac] :is(.bt-pane, .bt-panel) .bt-drawer-top:not(:popover-open) {',
      'html[data-ds-enhance-mac][data-windows-titlebar] .bt-leftcol {',
      'html[data-ds-enhance-mac] .bt-side-top .bt-brand {',
    ]) expect(nativeCss).toContain(selector)
  })
})

describe('caption-band scripts', () => {
  it('does not mount the toolbar shift or panel-actions rewriter on Windows', () => {
    vi.spyOn(window.navigator, 'platform', 'get').mockReturnValue('Win32')
    apply(ctx)
    expect(mocks.installSidebarToolbar).not.toHaveBeenCalled()
    expect(mocks.installPanelActions).not.toHaveBeenCalled()
  })

  it('mounts both rewriters on macOS', () => {
    vi.spyOn(window.navigator, 'platform', 'get').mockReturnValue('MacIntel')
    apply(ctx)
    expect(mocks.installSidebarToolbar).toHaveBeenCalledTimes(1)
    expect(mocks.installPanelActions).toHaveBeenCalledTimes(1)
  })
})
