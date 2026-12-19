// @vitest-environment jsdom
import { expect, it, vi } from 'vitest'
import { nativeImageTarget, registerNativeAttachmentMenu } from '../src/client/surfaces/ds-bot/native-attachment-menu.ts'

it('claims only conversation and workspace images, then removes its listener on unload', () => {
  document.body.innerHTML = `<div class="dsb-conversation-seat"><div class="dsb-chat"><div data-bt-flow><a href="https://example.com"><img id="chat" src="https://example.com/a.png"></a><img id="avatar" class="bt-mark-img" src="https://example.com/a.png"></div><img id="draft" src="https://example.com/a.png"></div></div><aside class="bt-panel"><div class="dsb-pv-image-shell"><div class="dsb-pv-image-actions"><button data-copy-state="idle">Copy</button><button>Save</button></div><img class="dsb-pv-image" id="preview" src="data:image/png;base64,AA=="></div></aside>`
  const chat = document.querySelector<HTMLImageElement>('#chat')!
  const preview = document.querySelector<HTMLImageElement>('#preview')!
  expect(nativeImageTarget(document, chat)?.preview).toBe(false)
  expect(nativeImageTarget(document, preview)?.copy?.textContent).toBe('Copy')
  expect(nativeImageTarget(document, document.querySelector('#draft'))).toBeUndefined()
  expect(nativeImageTarget(document, document.querySelector('#avatar'))).toBeUndefined()
  const cleanup: (() => void)[] = []
  const slot = vi.fn()
  registerNativeAttachmentMenu({ effect: fn => cleanup.push(fn()), get: () => ({ createElement: vi.fn(), useState: vi.fn(), useEffect: vi.fn() }), slot }, document)
  expect(slot).toHaveBeenCalledWith(expect.objectContaining({ name: 'shell.overlay' }), expect.any(Function))
  const right = () => chat.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 }))
  expect(right()).toBe(false)
  cleanup.forEach(fn => fn())
  expect(right()).toBe(true)
  document.body.replaceChildren()
})

it('claims a deliverable card across its whole surface and leaves transcript selection alone', () => {
  document.body.innerHTML = `
    <div class="dsb-conversation-seat"><div class="dsb-chat"><div data-bt-flow>
      <p id="text">Selectable transcript</p>
      <div class="dsb-deliverables"><div class="dsb-deliverable" id="card">
        <span class="dsb-deliverable-icon" id="icon"><svg></svg></span>
        <button class="dsb-deliverable-link" id="name">Report.xlsx</button>
        <div class="dsb-deliverable-actions"><span class="bt-file-save"><button>Save</button></span></div>
      </div><div class="dsb-deliverable" id="unavailable"><span class="bt-file-save"><button disabled>Saving…</button></span></div></div>
    </div></div></div>`
  const cleanups: (() => void)[] = []
  registerNativeAttachmentMenu({ effect: fn => cleanups.push(fn()), get: () => ({ createElement: vi.fn(), useState: vi.fn(), useEffect: vi.fn() }), slot: vi.fn() }, document)
  const hostMenu = vi.fn()
  document.addEventListener('contextmenu', hostMenu)
  const right = (selector: string) => document.querySelector(selector)!.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 }))
  const selection = document.getSelection()!
  selection.selectAllChildren(document.querySelector('#name')!)
  expect(right('#name')).toBe(false)
  expect(right('#icon svg')).toBe(false)
  expect(right('#card')).toBe(false)
  expect(hostMenu).not.toHaveBeenCalled()
  selection.selectAllChildren(document.querySelector('#text')!)
  expect(right('#text')).toBe(true)
  expect(selection.toString()).toBe('Selectable transcript')
  expect(right('#unavailable')).toBe(true)
  expect(hostMenu).toHaveBeenCalledTimes(2)
  cleanups.forEach(fn => fn())
  expect(right('#card')).toBe(true)
  document.removeEventListener('contextmenu', hostMenu)
  document.body.replaceChildren()
})

it('navigates image menu items and dismisses with Tab or Escape', () => {
  document.body.innerHTML = `<div class="dsb-conversation-seat"><div class="dsb-chat"><div data-bt-flow><button id="trigger"><img src="data:image/png;base64,AA=="></button></div></div></div><div data-dsh-image-menu role="menu"><button>First</button><button>Second</button><button>Third</button></div>`
  const cleanup: (() => void)[] = []
  registerNativeAttachmentMenu({ effect: fn => cleanup.push(fn()), get: () => ({ createElement: vi.fn(), useState: vi.fn(), useEffect: vi.fn() }), slot: vi.fn() }, document)
  const trigger = document.querySelector<HTMLButtonElement>('#trigger')!
  const image = trigger.querySelector('img')!
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-dsh-image-menu] button')]
  const open = () => image.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 }))
  const key = (name: string) => document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }))
  open(); buttons[0]!.focus()
  expect(key('ArrowDown')).toBe(false); expect(document.activeElement).toBe(buttons[1])
  key('End'); expect(document.activeElement).toBe(buttons[2])
  key('ArrowDown'); expect(document.activeElement).toBe(buttons[0])
  key('ArrowUp'); expect(document.activeElement).toBe(buttons[2])
  key('Home'); expect(document.activeElement).toBe(buttons[0])
  expect(key('Tab')).toBe(true)
  expect(key('ArrowDown')).toBe(true); expect(document.activeElement).toBe(buttons[0])
  open(); buttons[1]!.focus(); expect(key('Escape')).toBe(false); expect(document.activeElement).toBe(trigger)
  cleanup.forEach(fn => fn()); document.body.replaceChildren()
})
