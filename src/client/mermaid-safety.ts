/** Only render bounded, settled flowcharts without Mermaid directives or HTML. */
export function isSafeFlowchart(code: string, streaming: boolean): boolean {
  return !streaming && code.length <= 20000
    && /^\s*(?:flowchart|graph)\s+(?:TD|TB|BT|LR|RL)\b/i.test(code)
    && !/%%\s*\{|^\s*---|\b(?:click|link|style|classDef|linkStyle)\b|@\s*\{|(?:https?|file|data|javascript)\s*:|<\s*(?!br\s*\/?\s*>)/im.test(code)
}
