/**
 * dsh-enhance browser half.
 *
 * Three responsibilities, all owned by this plugin's fiber:
 * 1. global presentation migrated out of the installer's injected styles;
 * 2. the transcript selection toolbar — carry a passage into the current draft,
 *    or open a side conversation seeded with it;
 * 3. the right-click menu on file mentions in chat messages.
 */
import type { Context } from '@deepseek-ai/cordis'
import { createRoot } from 'react-dom/client'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-resources/client'
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar-right/client'
import type {} from '@deepseek-ai/dsh-client-ui-workspace/client'
import type {} from '@deepseek-ai/dsh-api-session-controller/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type { TranslateNS } from '@deepseek-ai/dsh-client-ui-slots'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import type { WorkspaceId } from '@deepseek-ai/dsh-api-workspace-controller'
import { installStyles } from './styles.ts'
import { installWhaleBubbles } from './whale-bubbles.ts'
import { installSidebarFloor } from './sidebar-floor.ts'
import { installSidebarTopRow } from './sidebar-top-row.ts'
import { installPanelWidths } from './surfaces/ds-bot/panel-widths.ts'
import { installSidebarBounce } from './surfaces/ds-bot/sidebar-bounce.ts'
import { installLiquidGlass } from './surfaces/ds-bot/liquid-glass.ts'
import { installAutoLoadEarlier } from './surfaces/ds-bot/auto-load-earlier.ts'
import { installPanelActions } from './surfaces/ds-bot/panel-actions.ts'
import { installFooterPanels } from './surfaces/ds-bot/footer-panels.ts'
import { installSectionStats } from './section-stats.ts'
import { pageStorage, rememberSidebarWidth, startupSidebarWidth } from './sidebar-width.ts'
import { installStartupGeometry, isDesktopShell } from './window-geometry.ts'
import { installTurnBadge } from './turn-badge.ts'
import { installFileMenu } from './file-menu.ts'
import { LOCALE_NS, en, zh } from './locales.ts'
import { currentSurface, featuresFor, isMacPlatform } from './surface.ts'
import { registerMermaidChat, registerMermaidPreview } from './mermaid-preview.tsx'

/** The one side conversation this page opens; later requests add to it. */
let openSideChat: SessionId | undefined

/**
 * The open that is in flight, so a second click joins it instead of creating a
 * second conversation (a created-but-unused session is never reclaimed).
 */
let openingSideChat: Promise<void> | undefined
import { AnnotationSeat, type AnnotationSeatInjected } from './AnnotationSeat.tsx'
import { AnnotationDisplay } from './AnnotationDisplay.tsx'
import { ANNOTATION_RULE_ID, annotationDisplayRule } from './annotation-display.ts'
import { addAnnotation, type AnnotationAnchor } from './annotations.ts'
import { registerSideChat, rememberTitle, sideChatAddress } from './side-chat.ts'

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    /** Copy owned by the transcript selection toolbar. */
    'dshEnhance': keyof typeof zh
  }
}

/** Required services: slots, dictionaries, the Session Remote, session status, the Workspace list, and the right Sidebar. */
export const inject = ['slots', 'locale', 'sessions', 'uiSession', 'workspaces', 'conversation', 'sidebarRight', 'resources', 'sidebarRightTabs', 'remote', 'remote.session', 'uiConversation']

/**
 * Mount the plugin.
 * @param ctx - client root context.
 */
export function apply(ctx: Context): void {
  const t: TranslateNS<typeof LOCALE_NS> = ctx.locale.bind(LOCALE_NS)
  const surface = currentSurface()
  const features = featuresFor(surface)
  const macChrome = isMacPlatform(document)
  ctx.effect(() => ctx.locale.register(LOCALE_NS, { zh, en }), 'dsh-enhance: dictionaries')
  installStyles(ctx)
  if (surface !== 'ds-bot') {
    registerMermaidPreview(ctx)
    registerMermaidChat(ctx)
  }
  if (surface === 'ds-bot') {
    // The panel-actions rewriter belongs to the macOS caption-band layout: it
    // moves the top action row into the tab strip. On Windows it hides the
    // host's own gear / + / × row, so install it on macOS only.
    if (macChrome) ctx.effect(() => installPanelActions(document), 'dsh-enhance: DS Bot panel actions')
    ctx.effect(() => installSidebarBounce(document), 'dsh-enhance: DS Bot sidebar bounce')
    ctx.inject(['layout'], scope => {
      scope.effect(() => installFooterPanels(scope, document, (target, Icon) => {
        const root = createRoot(target)
        root.render(<Icon size={16} />)
        return () => root.unmount()
      }), 'dsh-enhance: DS Bot footer panels')
    })
  }
  // The whale on the empty page swims through a trail of small bubbles. The
  // bubbles are drawn by the stylesheet; this only lets them go at the fish.
  if (features.whale) ctx.effect(() => installWhaleBubbles(document), 'dsh-enhance: whale bubbles')
  if (features.fileMenu) ctx.effect(() => installFileMenu(ctx, t), 'dsh-enhance: file context menu')
  // The sidebar's minimum width is a module constant in the layout package, so the
  // drag gesture is taken over to allow 50px below it. The same module opens the
  // column at its narrowest on a first run, then at whatever width the reader left
  // it at: the layout store itself starts at 280px on every load.
  if (features.sidebarFloor) {
    const widthStore = pageStorage()
    ctx.effect(() => installSidebarFloor(document, {
      initialWidth: startupSidebarWidth(widthStore),
      onCommit: (width) => { rememberSidebarWidth(widthStore, width) },
    }), 'dsh-enhance: sidebar floor')
  }
  // Plugins that register a sidebar footer action land at the bottom, beside the
  // account row. The footer's container is moved into the panel row so every
  // plugin icon shares the top list (wrapping with the sidebar's width)
  // regardless of the slot it was registered in.
  if (features.sidebarTopRow) ctx.effect(() => installSidebarTopRow(document), 'dsh-enhance: sidebar top row')
  // DS Bot's two columns clamp their widths in a private layout constant. This
  // owns the expanded drag gesture on that surface so the sidebar can narrow to
  // 220px and the details panel to 260px; the browser panel keeps its own range.
  if (features.panelWidths) ctx.effect(() => installPanelWidths(document), 'dsh-enhance: panel widths')
  // Frosted blur alone reads as plastic. This publishes the rim refraction of
  // the session pill as a CSS variable chrome.ts consumes; when the shell
  // cannot refract, the variable stays unset and the frosted fallback applies.
  if (features.liquidGlass) ctx.effect(() => installLiquidGlass(document), 'dsh-enhance: liquid glass')
  // The host only loads the previous page when its "Load earlier" button is
  // clicked. This clicks it as the reader scrolls back up and shows a light
  // indicator while the older page is on its way. The reading position is
  // this module's own work: it keeps the row the reader was on in place and
  // gives the growth of the older page back to the scroller, because the
  // host's own paging anchor holds the first row of the list and not the
  // row the reader was reading.
  if (features.autoLoadEarlier) ctx.effect(() => installAutoLoadEarlier(ctx, document, t), 'dsh-enhance: auto load earlier')
  // The "Workspaces" heading names the tree under it and nothing more. The row
  // that replaces it counts sessions and workspaces, and switches to running
  // and unread counts while either of those is above zero.
  if (features.sectionStats) {
    // DS Bot does not provide uiSession.sessionStatus; mount the DSH-only
    // projections in a child fiber so the plugin still activates there.
    ctx.inject(['uiSession.sessionStatus'], scope => {
      scope.effect(() => installSectionStats(scope, document), 'dsh-enhance: section stats')
    })
  }
  // The Electron shell opens at a fixed 1280x820 and remembers nothing; the page it
  // shows is allowed to size the window, so the first launch fills the work area and
  // later launches reopen at the frame the last one closed with. A browser tab has
  // no work area to fill, so the check keeps the module off that path entirely.
  if (features.windowGeometry && isDesktopShell()) {
    ctx.effect(() => installStartupGeometry(window), 'dsh-enhance: window geometry')
  }
  // DSH reports unread completions to its Host route and the browser Badging API.
  if (features.badge) {
    ctx.inject(['uiSession.sessionStatus'], scope => {
      scope.effect(() => installTurnBadge(scope), 'dsh-enhance: turn badge')
    })
  }
  if (features.sideChat) registerSideChat(ctx, t)

  /**
   * Open a side conversation beside the current one and hand it the passage as
   * an annotation, not as typed text.
   *
   * The side chat keeps the same interaction as the main composer: the passage
   * arrives as one entry in that conversation's annotation pill, so the reader
   * can see what was quoted, edit the instruction there, and fold it into the
   * message with the same gesture. Writing the quote straight into the draft
   * would bury the field they are about to type in.
   * @param passage - the marked passage.
   * @param note - the instruction typed in the popover, when present.
   * @param sourceSessionId - the transcript the passage was selected in.
   * @param anchor - where the passage sits in that transcript.
   * @returns completion once the tab carries the conversation.
   */
  const askInSideChat = async (
    passage: string,
    note = '',
    sourceSessionId?: string,
    anchor?: AnnotationAnchor,
  ): Promise<void> => {
    // One open at a time: the panel takes a round trip to appear, and a second
    // click during it would create a conversation nobody ever looks at.
    if (openingSideChat !== undefined) {
      await openingSideChat
      return
    }
    const work = (async (): Promise<void> => {
      // The conversation belongs where the passage was read. Creating it in
      // some other workspace moves the session list under the reader and makes
      // the sidebar open a conversation from a workspace that is not on screen.
      const workspaceId = workspaceFor(ctx, sourceSessionId)
      if (workspaceId === undefined) throw new Error(t('error.noWorkspace'))
      const sessionId = sideChatSession()
        ?? (await createSideChatSession(ctx, workspaceId))
      // Reuse the open tab: every request lands in the same side conversation, so a
      // second "Ask in side chat" adds to the panel that is already on screen
      // instead of stacking a new tab per click.
      rememberTitle(sessionId, firstLine(passage))
      // Filed under the side conversation, but pinned in the transcript it quotes:
      // the reader selected these words here, so the pin stays here.
      addAnnotation(sessionId, passage, note, anchor, sourceSessionId)
      // The tab owns the retained conversation, so opening it is what mounts the
      // composer the annotation pill renders into. `revealIfOpened` (the default)
      // focuses the existing tab for this address rather than duplicating it.
      ctx.sidebarRight.openResource(sideChatAddress(sessionId))
    })()
    openingSideChat = work
    try {
      await work
    } finally {
      if (openingSideChat === work) openingSideChat = undefined
    }
  }

  // The seat lives on the composer's overlay anchor: it renders the annotation
  // pill inside the card's own frame and portals the annotation popover next to
  // the live selection.
  if (features.annotations) ctx.effect(() => ctx.slots.inject('conversation.input.overlay', () => ctx.slots.register({
    name: 'conversation.input.overlay',
    id: 'dsh-enhance-annotations',
    order: 10,
    locale: LOCALE_NS,
    inject: (): AnnotationSeatInjected => ({ askInSideChat }),
  }, AnnotationSeat)), 'dsh-enhance: annotation seat')

  // A sent annotation keeps its exact wire text — the model still receives the
  // numbered entries and copying the message still yields them — but the
  // transcript paints each entry as a labelled group. The rule lifts the entries
  // out of the message text; the renderer draws them. Both run on the shared
  // conversation text factory, so DSH and DS Bot get the same display.
  if (features.annotations) {
    ctx.effect(() => ctx.uiConversation.userText.register(annotationDisplayRule), 'dsh-enhance: annotation display rule')
    ctx.effect(() => ctx.slots.inject('conversation.user.text.node', () => ctx.slots.register({
      name: 'conversation.user.text.node',
      key: ANNOTATION_RULE_ID,
      priority: 100,
      inject: () => ({ t }),
    }, AnnotationDisplay)), 'dsh-enhance: annotation display')
  }
}

/**
 * The workspace a side conversation for one passage belongs in.
 *
 * A Workspace is the container a session is listed under; the reader asked from
 * a conversation, so that conversation's own workspace is the answer. Falling
 * back to the first workspace keeps the gesture working before the list has
 * loaded.
 * @param ctx - client root carrying the Workspace list.
 * @param sourceSessionId - conversation the passage was selected in.
 * @returns the workspace to create the side conversation in.
 */
function workspaceFor(ctx: Context, sourceSessionId?: string): WorkspaceId | undefined {
  const items = ctx.workspaces.list.getSnapshot().items
  if (sourceSessionId !== undefined) {
    const owner = items.find(item => item.sessionIds?.includes(sourceSessionId) === true)
    if (owner !== undefined) return owner.workspaceId
  }
  return items[0]?.workspaceId
}

/**
 * The side conversation this page keeps open, once one exists.
 * @returns the remembered session id, or undefined before the first request.
 */
function sideChatSession(): SessionId | undefined {
  return openSideChat
}

/**
 * Create the side conversation and remember it.
 * @param ctx - client root carrying the Session controller.
 * @param workspaceId - workspace the conversation belongs to.
 * @returns the new session id.
 */
async function createSideChatSession(ctx: Context, workspaceId: WorkspaceId): Promise<SessionId> {
  const created = await ctx.sessions.create({ workspaceId })
  openSideChat = created as SessionId
  return openSideChat
}

/**
 * First non-empty line of a passage, trimmed for a tab title.
 * @param text - the seeded prompt.
 * @returns a short title.
 */
function firstLine(text: string): string {
  const line = text.split('\n').find(candidate => candidate.trim().length > 0) ?? text
  const trimmed = line.replace(/^>\s?/, '').trim()
  return trimmed.length > 48 ? `${trimmed.slice(0, 47)}…` : trimmed
}
