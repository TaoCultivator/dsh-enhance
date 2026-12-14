import { css as chatMarkdown } from '../../styles/chat-markdown.ts'
import { css as documentPreview } from '../../styles/document-preview.ts'
import { appearanceChromeCss } from './chrome.ts'

/**
 * The host's Files fence reserves room for its floating language chip with
 * `.md-code[data-has-lang] pre { padding-top: 34px }`. The shared document
 * theme's `pre` padding would win the !important contest and flatten that
 * reservation, dropping the chip onto the first code line, so the native
 * remap keeps the theme's frame but leaves the pre's padding to the host.
 */
export const nativeDocumentPreviewCss = documentPreview
  .replaceAll('[data-document-markdown]', '.dsb-pv-md')
  .replace('  padding: 1em 20px !important;\n  overflow-x: auto;', '  overflow-x: auto;')

const legacyAssistant = '[data-chat-flow-kind="assistant-step"]'
const legacyMarkdown = '[class*="_markdown"]'
const nativeAssistant = '.dsb-dsh-asst-body'

export const nativeChatMarkdownCss = chatMarkdown.replaceAll(legacyAssistant, `${nativeAssistant}, ${legacyAssistant}`)

export function buildAppearanceStylesheet(): string {
  // The Bot and Classic transcripts both render md_markdown inside their own assistant body.
  const markdown = ':is(.bt-bubble, .dsb-dsh-asst-body) .md_markdown'
  const appearanceChatCss = chatMarkdown
    .replaceAll(`:is(${legacyAssistant}, ${legacyMarkdown})`, markdown)
    .replaceAll(legacyMarkdown, markdown)
    .replace(/^\.md-code-block\b/gm, `${markdown} .md-code-block`)
  return `/* BEGIN dsh-enhance DS Bot 0.4.1 appearance */
${appearanceChromeCss().trim()}

${appearanceChatCss.trim()}

${nativeDocumentPreviewCss.trim()}
/* END dsh-enhance DS Bot 0.4.1 appearance */
`
}
