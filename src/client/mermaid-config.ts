/** One Mermaid init for both surfaces: labels render as SVG text, never HTML. */

/**
 * The stack mermaid writes into the diagram's own stylesheet. SVG text labels
 * are measured and rendered with this same declared stack, so the exported
 * image never depends on the host page's typography.
 */
export const MERMAID_FONT_FAMILY = '"trebuchet ms", verdana, arial, sans-serif'

export const MERMAID_INIT = {
  startOnLoad: false,
  securityLevel: 'strict',
  // HTML labels render as foreignObject, whose fixed measured width clips text
  // whenever the host page styles the label elements differently from the
  // exported image (DS Bot's chat CSS does). SVG <text> labels cannot clip.
  htmlLabels: false,
  flowchart: { htmlLabels: false },
  maxTextSize: 20000,
  fontFamily: MERMAID_FONT_FAMILY,
} as const
