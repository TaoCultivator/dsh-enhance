import { installStyleSheets } from './styles.ts'
import { nativeChatMarkdownCss, nativeDocumentPreviewCss } from './surfaces/ds-bot/appearance.ts'
import { nativeCss } from './surfaces/ds-bot/chrome.ts'
import { css as markdownAnchors } from './surfaces/ds-bot/markdown-anchors.ts'
import { installLiquidGlass } from './surfaces/ds-bot/liquid-glass.ts'
import { installPanelWidths } from './surfaces/ds-bot/panel-widths.ts'
import { installSidebarBounce } from './surfaces/ds-bot/sidebar-bounce.ts'
import { installSidebarScrollbar } from './surfaces/ds-bot/sidebar-scrollbar.ts'
import { installSidebarToolbar } from './surfaces/ds-bot/sidebar-toolbar.ts'
import { installPanelActions } from './surfaces/ds-bot/panel-actions.ts'
import { installNativeAnnotations } from './surfaces/ds-bot/native-annotations.ts'
import { installNativeAnnotationHistory } from './surfaces/ds-bot/native-annotation-history.ts'
import { installNativeFileMenu } from './surfaces/ds-bot/native-file-menu.ts'
import { registerNativeAttachmentMenu } from './surfaces/ds-bot/native-attachment-menu.ts'
import { registerNativeMermaid } from './surfaces/ds-bot/native-mermaid.ts'
import { registerNativeFooterPanels, type NativePluginContext } from './surfaces/ds-bot/native-footer-panels.ts'
import { hideNativePanelRows } from './surfaces/ds-bot/native-panel-rows.ts'
import { css as annotationDisplay } from './styles/annotation-display.ts'
import { css as fileMenu } from './styles/file-menu.ts'
import { css as interactions } from './surfaces/ds-bot/native-interactions.css.ts'
import { isMacPlatform } from './surface.ts'

const nativeSheets = [
  ['document-preview.css', nativeDocumentPreviewCss],
  ['chat-markdown.css', nativeChatMarkdownCss],
  ['ds-bot-chrome.css', nativeCss],
  ['ds-bot-markdown-anchors.css', markdownAnchors],
  ['annotation-display.css', annotationDisplay],
  ['file-menu.css', fileMenu],
  ['ds-bot-interactions.css', interactions],
] as const

/** Standalone DS Bot ESM entry for the host's UI plugin runtime. */
export function apply(ctx: NativePluginContext): void {
  if (typeof document === 'undefined') return
  const macChrome = isMacPlatform(document)
  installStyleSheets(ctx, document, 'ds-bot', nativeSheets)
  ctx.effect(() => installSidebarBounce(document))
  ctx.effect(() => installSidebarScrollbar(document))
  if (macChrome) ctx.effect(() => installSidebarToolbar(document))
  ctx.effect(() => installLiquidGlass(document))
  let sidebarWidth: number | undefined
  let setHostSidebarWidth: ((width: number) => void) | undefined
  ctx.effect(() => installPanelWidths(document, width => {
    sidebarWidth = width
    setHostSidebarWidth?.(width)
  }))
  observeSidebarWidth(ctx, setter => {
    setHostSidebarWidth = setter
    if (setter && sidebarWidth !== undefined) setter(sidebarWidth)
  })
  if (macChrome) ctx.effect(() => installPanelActions(document, { native: true }))
  const enterToSend = observeEnterToSend(ctx)
  ctx.effect(() => installNativeAnnotations(document, enterToSend))
  ctx.effect(() => installNativeAnnotationHistory(document))
  registerNativeAttachmentMenu(ctx, document)
  registerNativeMermaid(ctx)
  ctx.effect(() => installNativeFileMenu(document))
  registerNativeFooterPanels(ctx, document)
  hideNativePanelRows(ctx, document)
}

/** Sync committed plugin widths to the native layout action used by its Browser cap. */
function observeSidebarWidth(ctx: NativePluginContext, bind: (setter?: (width: number) => void) => void) {
  const react = ctx.get?.('react') as { useEffect: (mount: () => () => void, deps: readonly unknown[]) => void } | undefined
  if (!react) return
  ctx.slot?.({ name: 'shell.overlay', id: 'dsh-enhance:sidebar-width' }, function SidebarWidthBridge(props: { actions?: { setSidebarWidth?: (width: number) => void } } = {}) {
    const actions = props.actions
    react.useEffect(() => {
      const setWidth = actions?.setSidebarWidth
      if (typeof setWidth !== 'function') return () => {}
      bind(width => setWidth.call(actions, width))
      return () => bind(undefined)
    }, [actions])
    return null
  })
}

interface ComposerOverlayProps {
  useRoster?: (selector: (state: { prefs?: { enterToSend?: boolean } }) => boolean) => boolean
}

/** The native shell supplies roster hooks to its overlay slot. */
function observeEnterToSend(ctx: NativePluginContext) {
  let value: boolean | undefined
  const react = ctx.get?.('react') as { useEffect: (mount: () => () => void, deps: readonly unknown[]) => void } | undefined
  if (react) ctx.slot?.({ name: 'shell.overlay', id: 'dsh-enhance:composer-preferences' }, function ComposerPreferences(props: ComposerOverlayProps = {}) {
    const preference = props.useRoster?.(state => state?.prefs?.enterToSend !== false)
    react.useEffect(() => {
      value = preference
      return () => { value = undefined }
    }, [preference])
    return null
  })
  return () => value
}
