import type { Block } from './structure'

const SKIP = new Set(['script', 'style', 'nav', 'svg', 'head', 'img', 'noscript', 'iframe'])
const HEADING = /^h([1-6])$/
const LEAF = new Set(['p', 'li', 'dt', 'dd', 'pre', 'figcaption', 'td', 'th', 'caption'])

const norm = (s: string | null) => (s ?? '').replace(/[\s ]+/g, ' ').trim()

/**
 * Parcourt un arbre DOM (HTML de mammoth ou XHTML d'EPUB) et en tire une
 * liste de blocs (titres / paragraphes) dans l'ordre du document.
 */
export function htmlToBlocks(root: Element): Block[] {
  const out: Block[] = []

  const walk = (el: Element) => {
    for (const node of Array.from(el.childNodes)) {
      if (node.nodeType === 3) {
        // texte directement posé dans un conteneur (div, body, section…)
        const t = norm(node.textContent)
        if (t.length > 0) out.push({ type: 'paragraph', text: t })
        continue
      }
      if (node.nodeType !== 1) continue
      const child = node as Element
      const tag = child.tagName.toLowerCase()
      if (SKIP.has(tag)) continue
      const h = HEADING.exec(tag)
      if (h) {
        const t = norm(child.textContent)
        if (t) out.push({ type: 'heading', level: Number(h[1]), text: t })
      } else if (LEAF.has(tag)) {
        // un <li>/<td> peut contenir des blocs : on descend s'il y en a
        if (child.querySelector('p, ul, ol, table, h1, h2, h3, h4, h5, h6')) walk(child)
        else {
          const t = norm(child.textContent)
          if (t) out.push({ type: 'paragraph', text: t })
        }
      } else if (tag === 'br' || tag === 'hr') {
        continue
      } else {
        // texte « mixte » : si le conteneur n'a que des éléments inline, c'est un paragraphe
        const hasBlock = child.querySelector('p, div, ul, ol, table, blockquote, section, h1, h2, h3, h4, h5, h6, pre')
        if (!hasBlock) {
          const t = norm(child.textContent)
          if (t) out.push({ type: 'paragraph', text: t })
        } else walk(child)
      }
    }
  }

  walk(root)
  return out
}
