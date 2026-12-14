import { describe, expect, it, vi } from 'vitest'
import { verifyDiagramImage } from '../src/client/mermaid-image.ts'

function fakeImage(decode: () => Promise<void> = () => Promise.resolve()) {
  return { src: '', naturalWidth: 100, onload: null, onerror: null, decode } as unknown as HTMLImageElement
}

describe('Mermaid image readiness', () => {
  it('reveals a decoded image only after load and decode', async () => {
    let finish!: () => void
    const image = fakeImage(() => new Promise<void>(resolve => { finish = resolve }))
    const ready = vi.fn()
    verifyDiagramImage('blob:valid', ready, () => image)
    image.onload!.call(image, new Event('load'))
    expect(ready).not.toHaveBeenCalled()
    finish()
    await Promise.resolve()
    expect(ready).toHaveBeenCalledOnce()
  })
  it('keeps the source on load or decode failure', async () => {
    const ready = vi.fn()
    const invalid = fakeImage()
    verifyDiagramImage('blob:invalid', ready, () => invalid)
    invalid.onerror!.call(invalid, new Event('error'))
    const undecodable = fakeImage(() => Promise.reject(new Error('decode failed')))
    verifyDiagramImage('blob:undecodable', ready, () => undecodable)
    undecodable.onload!.call(undecodable, new Event('load'))
    await Promise.resolve()
    await Promise.resolve()
    expect(ready).not.toHaveBeenCalled()
  })
  it('ignores a late decode after cancellation', async () => {
    let finish!: () => void
    const image = fakeImage(() => new Promise<void>(resolve => { finish = resolve }))
    const ready = vi.fn()
    const cancel = verifyDiagramImage('blob:pending', ready, () => image)
    image.onload!.call(image, new Event('load'))
    cancel()
    finish()
    await Promise.resolve()
    expect(ready).not.toHaveBeenCalled()
    expect(image.onload).toBeNull()
    expect(image.src).toBe('')
  })
})
