import { useEffect, useRef, useState, useSyncExternalStore, createElement } from 'react'
import { MarkdownDelegateProvider, useMarkdownDelegate, FenceCodeBlock, FenceMathBlock } from '@deepseek-ai/dsh-client-ui-primitives'
import mermaid from 'mermaid'
import { isSafeFlowchart } from './mermaid-safety.ts'
import { verifyDiagramImage } from './mermaid-image.ts'
import { MERMAID_INIT } from './mermaid-config.ts'

const PREVIEW_ID = 'dsh-enhance/markdown-mermaid'
const ORIGINAL_ID = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/markdown'
let serial = 0

/** A diagram never replaces its source until rendering has succeeded. */
function Diagram({ code, streaming, fallback, label }: { code: string; streaming: boolean; fallback: any; label: string }) {
  const [diagram, setDiagram] = useState<{ url: string; width: number; code: string } | null>(null)
  const staging = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let current = true
    let objectUrl = ''
    let cancelImage = () => {}
    setDiagram(null)
    // Directives can change Mermaid's security settings. Links and embedded
    // markup are deliberately left as source instead of being executed.
    if (!isSafeFlowchart(code, streaming)) return () => { current = false }
    mermaid.initialize({ ...MERMAID_INIT })
    if (!staging.current) return () => { current = false }
    mermaid.render(`dsh-enhance-mermaid-${++serial}`, code, staging.current).then(({ svg }) => {
      if (!current) return
      // Mermaid emits HTML entities in SVG. Parse inert HTML and serialize the
      // SVG node to XML so browsers can load it as an isolated image.
      const node = new DOMParser().parseFromString(svg, 'text/html').querySelector('svg')
      const viewBox = node?.getAttribute('viewBox')
      const width = Number(viewBox?.split(/[\s,]+/)[2])
      if (!node || !Number.isFinite(width) || width <= 0 || width > 5000) return
      objectUrl = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(node)], { type: 'image/svg+xml' }))
      cancelImage = verifyDiagramImage(objectUrl, () => {
        if (current) setDiagram({ url: objectUrl, width, code })
      })
    }).catch(() => {})
    return () => { current = false; cancelImage(); if (objectUrl) URL.revokeObjectURL(objectUrl) }
  }, [code, streaming])
  return <><div ref={staging} aria-hidden="true" style={{ position: 'fixed', visibility: 'hidden', pointerEvents: 'none', left: -10000, top: 0 }} />{diagram && diagram.code === code && !streaming ? <div tabIndex={0} aria-label={label} style={{ overflowX: 'auto', margin: '1em 0', background: '#fff' }}><img src={diagram.url} alt={label} onError={() => setDiagram(null)} style={{ display: 'block', width: diagram.width, maxWidth: 'none', height: 'auto' }} /></div> : fallback}</>
}

/** Add one language layer to Chat while retaining the host's default fence. */
export function registerMermaidChat(ctx: any): void {
  ctx.effect(() => ctx.slots.inject('conversation.chat.markdown.fence', () => ctx.slots.register({
    name: 'conversation.chat.markdown.fence', key: 'mermaid', id: 'dsh-enhance/mermaid-fence', locale: 'dshEnhance',
  }, function MermaidChatFence({ code, streaming, children, t }: any) {
    return <Diagram code={code} streaming={streaming} fallback={children} label={t('mermaid.flowchart')} />
  })), 'dsh-enhance: Mermaid chat fence')
}

export function registerMermaidPreview(ctx: any): void {
  ctx.inject(['documentPreviews'], (scope: any) => {
    const t = scope.locale.bind('documentMarkdown')
    const translate = scope.locale.bind('dshEnhance')
    scope.effect(() => scope.slots.inject('sidebar.right.tab.document', () => {
      let dispose: (() => void) | undefined
      const sync = () => {
        const original = scope.slots.entries('sidebar.right.tab.document').some((entry: any) => entry.options.key === ORIGINAL_ID)
        if (original && !dispose && MarkdownDelegateProvider && useMarkdownDelegate && FenceCodeBlock && FenceMathBlock) {
          dispose = scope.documentPreviews.register({ id: PREVIEW_ID, extensions: ['md', 'markdown'], priority: 'extension', title: () => 'Mermaid', loading: 'text-pages', wrap: false })
        } else if (!original && dispose) {
          dispose()
          dispose = undefined
        }
      }
      const stop = scope.slots.subscribe('sidebar.right.tab.document', sync)
      sync()
      return () => { stop(); dispose?.() }
    }))
    scope.effect(() => scope.slots.inject('sidebar.right.tab.document', () => scope.slots.register({ name: 'sidebar.right.tab.document', key: PREVIEW_ID }, function MermaidDocument(props: any) {
      const delegate = useMarkdownDelegate()
      const entries = useSyncExternalStore(
        (listener: () => void) => scope.slots.subscribe('sidebar.right.tab.document', listener),
        () => scope.slots.entries('sidebar.right.tab.document'),
      ) as any[]
      const original = entries.find((entry: any) => entry.options.key === ORIGINAL_ID)?.component
      if (!original) return null
      const labels = { copyLabel: t('code.copy'), copiedLabel: t('code.copied'), toolbarLabels: { codeLabel: t('codeBlock.title'), wrapLabel: t('codeBlock.wrap'), unwrapLabel: t('codeBlock.unwrap') } }
      const renderCode = (fence: any) => {
        const fallback = fence.lang === 'math' && !fence.streaming ? <FenceMathBlock code={fence.code} /> : <FenceCodeBlock {...fence} labels={labels} />
        return fence.lang === 'mermaid' ? <Diagram code={fence.code} streaming={fence.streaming} fallback={fallback} label={translate('mermaid.flowchart')} /> : fallback
      }
      return <MarkdownDelegateProvider {...delegate} renderCode={renderCode}>{createElement(original as any, { ...props, t })}</MarkdownDelegateProvider>
    })))
  })
}
