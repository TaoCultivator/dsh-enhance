import { css as annotationToolbarCss } from '../../styles/toolbar.ts'

export const css = annotationToolbarCss + String.raw`
/* DS Bot supplies the shared annotation palette through its own theme tokens. */
:is(.ds-annotation-editor, .ds-annotation-tray, .dsh-enhance-tray__list) {
  --dsw-alias-bg-layer-1: var(--bt-card);
  --dsw-alias-bg-layer-2: var(--bt-bubble, var(--bt-card));
  --dsw-alias-border-l3: var(--bt-line-2);
  --dsw-alias-label-primary: var(--bt-ink);
  --dsw-alias-label-primary-foreground: var(--bt-main, var(--bt-card));
  --dsw-alias-label-secondary: color-mix(in srgb, var(--bt-ink) 73%, var(--bt-card));
  --dsw-alias-label-tertiary: color-mix(in srgb, var(--bt-ink) 55%, var(--bt-card));
  --dsw-alias-interactive-bg-hover: var(--bt-hover);
  --dsw-alias-state-business-primary: var(--bt-accent);
  -webkit-app-region: no-drag;
}
body[data-ds-dark-theme] :is(.ds-annotation-editor, .ds-annotation-tray, .dsh-enhance-tray__list) {
  --dsw-alias-bg-layer-1: color-mix(in srgb, var(--bt-card) 98%, var(--bt-ink));
  --dsw-alias-bg-layer-2: color-mix(in srgb, var(--bt-card) 94%, var(--bt-ink));
}
.dsb-composer[data-bt-composer]:has(> .ds-annotation-tray) { padding-top: 40px !important; }
.ds-annotation-tray .dsh-enhance-tray__pill {
  border-radius: 999px;
  corner-shape: round !important;
}
.ds-annotation-tray :is(.dsh-enhance-tray__chip, .dsh-enhance-tray__clear) {
  border-radius: 999px;
  corner-shape: round !important;
}
.ds-annotation-tray :is(.dsh-enhance-tray__chip, .dsh-enhance-tray__clear):focus-visible {
  outline: 2px solid var(--bt-accent);
  outline-offset: -3px;
}
.bt-leftcol:is([data-left="open"], [data-left="drawer"]) > .bt-side:not(.bt-rail) > .bt-side-top {
  translate: var(--ds-sidebar-toolbar-shift, 0px) 0;
}
.dsh-enhance-tray__list { position: fixed; }
.ds-annotation-editor .dsh-enhance-popover__confirm {
  background: #fff;
  color: #000;
}
.ds-annotation-status { padding: 0 14px 8px; color: var(--bt-danger); }
.ds-annotation-status:empty { display: none; }
.dsb-composer-trailing:has(> .ds-annotation-send) > .dsb-send:disabled { display: none !important; }
.ds-annotation-pins { pointer-events: none; }
.ds-annotation-pins > .dsh-enhance-badge {
  position: fixed;
  z-index: 8;
  pointer-events: auto;
  -webkit-app-region: no-drag;
}
::highlight(ds-enhance-editing) { background-color: rgb(59 130 246 / 32%); color: inherit; }
body[data-ds-dark-theme] ::highlight(ds-enhance-editing) { background-color: rgb(96 165 250 / 34%); color: inherit; }
::highlight(ds-enhance-annotated) { background-color: rgb(247 173 49 / 46%); color: inherit; }
body[data-ds-dark-theme] ::highlight(ds-enhance-annotated) { background-color: rgb(247 173 49 / 34%); color: inherit; }
[data-ds-annotation-print] {
  --ds-annotation-print-size: var(--bt-chat-size, 14px);
  --dsw-alias-label-caption: var(--bt-ink-3);
  --dsw-alias-label-secondary: var(--bt-ink-2);
  --dsw-alias-label-primary: var(--bt-ink);
  font-size: 0 !important;
  line-height: 0;
  white-space: normal;
  user-select: none;
}
.ds-annotation-print {
  user-select: text;
  display: block;
  font-size: var(--ds-annotation-print-size);
  line-height: 1.55;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.ds-annotation-print .dsh-enhance-anno + .dsh-enhance-anno { margin-top: 10px; }
/* While the host follows the tail, let native scroll anchoring track late
   content growth. Once the reader leaves the tail, restore host anchoring. */
.dsb-scroll[data-bt-scroll][data-bt-following-tail="true"] > .dsb-column {
  overflow-anchor: none !important;
}
.dsb-scroll[data-bt-scroll][data-bt-following-tail="true"]::after {
  content: "";
  display: block;
  height: 1px;
  margin-top: -1px;
  overflow-anchor: auto !important;
}
/* Align the painted scrollbar with the sidebar edge while preserving row width. */
.bt-leftcol:is([data-left="open"], [data-left="drawer"]) > .bt-side:not(.bt-rail) > .bt-list {
  margin-right: var(--ds-sidebar-scroll-margin, -12px);
  padding-right: max(0px, calc(-12px - var(--ds-sidebar-scroll-margin, -12px)));
}
.bt-leftcol:is([data-left="open"], [data-left="drawer"]) > .bt-side:not(.bt-rail) > .bt-list::-webkit-scrollbar-thumb {
  border-left-width: 8px;
  border-right-width: 0;
  border-radius: 999px !important;
}
/* Reserve the inner four pixels for the thumb; resize remains available outside. */
.bt-leftcol:is([data-left="open"], [data-left="drawer"]) > .bt-leftcol-grip {
  width: 4px;
  right: -4px;
}
/* The host gradient assumes its original 8px grip straddles the edge.
   This 4px outside grip starts at the edge, so paint at its start. */
.bt-leftcol:is([data-left="open"], [data-left="drawer"]) > .bt-leftcol-grip:is(:hover, :active),
[data-ds-enhance-resizing] .bt-leftcol:is([data-left="open"], [data-left="drawer"]) > .bt-leftcol-grip {
  background: linear-gradient(to right, var(--bt-line-2) 0 2px, transparent 2px);
}
/* Center the guide beneath the existing expanded section chevron. */
.bt-leftcol .bt-sec[data-collapsed="false"]:hover .bt-sec-body-in::before {
  left: 9.75px;
}
/* The grouped row starts at 10px and the guide ends at 11.25px. Shift only
   the painted fill by 5px, leaving the button and its focus outline full width. */
.bt-leftcol .bt-sec[data-collapsed="false"] > .bt-sec-body > .bt-sec-body-in > .bt-row {
  isolation: isolate;
  background: transparent;
}
.bt-leftcol .bt-sec[data-collapsed="false"] > .bt-sec-body > .bt-sec-body-in > .bt-row::before {
  content: '';
  position: absolute;
  inset: 0 0 0 5px;
  z-index: -1;
  border-radius: inherit;
  corner-shape: inherit;
  background-color: var(--ds-group-row-fill, transparent);
  transition: inherit;
  pointer-events: none;
}
.bt-leftcol .bt-sec[data-collapsed="false"] > .bt-sec-body > .bt-sec-body-in > .bt-row:hover {
  --ds-group-row-fill: var(--bt-hover);
}
.bt-leftcol .bt-sec[data-collapsed="false"] > .bt-sec-body > .bt-sec-body-in > .bt-row:is(:active, [aria-current="page"]) {
  --ds-group-row-fill: var(--bt-active);
}
.ds-native-footer-shortcuts { display: contents; }
[data-ds-bot-enhance-open-artifact], [data-ds-bot-enhance-skills-manager] { -webkit-app-region: no-drag; }
.dsh-file-menu { -webkit-app-region: no-drag; }
.bt-panel[data-view="details"] > .bt-panel-view:has(> .bt-drawer-top [data-info-row="settings"]) > .bt-drawer-id > .bt-mark > .bt-mark[data-shape="image"] > .bt-mark-img {
  box-shadow: none;
}
.bt-drawer-top:popover-open .ds-native-conversation-actions { min-width: 0; }
`
