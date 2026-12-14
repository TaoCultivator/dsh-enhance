import mermaid from 'mermaid'
import { isSafeFlowchart } from '../../mermaid-safety.ts'
import { verifyDiagramImage } from '../../mermaid-image.ts'
import { MERMAID_INIT } from '../../mermaid-config.ts'
import type { NativePluginContext } from './native-footer-panels.ts'

interface ReactApi {
  createElement(type: unknown, props: Record<string, unknown> | null, ...children: unknown[]): unknown
  useEffect(effect: () => void | (() => void), deps: unknown[]): void
  useRef<T>(value: T): { current: T }
  useState<T>(value: T): [T, (value: T) => void]
  Fragment: unknown
}
interface FenceProps { code: string; streaming?: boolean; children?: unknown }
let serial = 0

/** Host owns the default fence; return its children until the image is decoded. */
export function registerNativeMermaid(ctx: NativePluginContext): void {
  const react = ctx.get?.('react') as ReactApi | undefined
  if (!ctx.slot || !react?.createElement || !react.useEffect || !react.useRef || !react.useState) return
  const h = react.createElement
  ctx.slot({ name: 'conversation.chat.markdown.fence', id: 'dsh-enhance:mermaid', key: 'mermaid' }, function MermaidFence({ code, streaming = false, children }: FenceProps) {
    const stage = react.useRef<HTMLDivElement | null>(null)
    const [diagram, setDiagram] = react.useState<{ code: string; width: number; url: string } | null>(null)
    react.useEffect(() => {
      let active = true
      let url = ''
      let cancelImage = () => {}
      setDiagram(null)
      if (!isSafeFlowchart(code, streaming) || !stage.current) return () => { active = false }
      mermaid.initialize({ ...MERMAID_INIT })
      mermaid.render(`dsh-enhance-native-mermaid-${++serial}`, code, stage.current).then(({ svg }) => {
        if (!active) return
        const node = new DOMParser().parseFromString(svg, 'text/html').querySelector('svg')
        const width = Number(node?.getAttribute('viewBox')?.split(/[\s,]+/)[2])
        if (!node || !Number.isFinite(width) || width <= 0 || width > 5000) return
        url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(node)], { type: 'image/svg+xml' }))
        cancelImage = verifyDiagramImage(url, () => { if (active) setDiagram({ code, width, url }) })
      }).catch(() => {})
      return () => { active = false; cancelImage(); if (url) URL.revokeObjectURL(url) }
    }, [code, streaming])
    return h(react.Fragment, null,
      h('div', { ref: stage, 'aria-hidden': true, style: { position: 'fixed', visibility: 'hidden', pointerEvents: 'none', left: -10000, top: 0 } }),
      diagram && diagram.code === code && !streaming
        ? h('div', { tabIndex: 0, 'aria-label': 'Mermaid', style: { overflowX: 'auto', margin: '1em 0', background: '#fff' } },
          h('img', { src: diagram.url, alt: 'Mermaid', onError: () => setDiagram(null), style: { display: 'block', width: diagram.width, maxWidth: 'none', height: 'auto' } }))
        : children)
  })
}
