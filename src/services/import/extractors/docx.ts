import { ImportError } from '../errors'
import { htmlToBlocks } from '../htmlBlocks'
import type { Extracted } from '../structure'

export async function extractDocx(file: File): Promise<Extracted> {
  const buffer = await file.arrayBuffer()
  const head = new Uint8Array(buffer, 0, Math.min(4, buffer.byteLength))
  if (!(head[0] === 0x50 && head[1] === 0x4b)) {
    // pas une archive ZIP : ancien .doc binaire ou fichier corrompu
    if (file.name.toLowerCase().endsWith('.doc') || (head[0] === 0xd0 && head[1] === 0xcf)) {
      throw new ImportError('unsupported', 'ancien format .doc : enregistrez-le en .docx')
    }
    throw new ImportError('corrupt')
  }

  let html: string
  const warnings: string[] = []
  try {
    const mammoth = (await import('mammoth/mammoth.browser')).default
    const res = await mammoth.convertToHtml(
      { arrayBuffer: buffer },
      { styleMap: ["p[style-name='Title'] => h1:fresh", "p[style-name='Titre'] => h1:fresh"] },
    )
    html = res.value
    if (res.messages.some((m) => m.type === 'error')) warnings.push('Certains éléments du document n’ont pas pu être convertis.')
  } catch (e) {
    throw new ImportError('corrupt', e instanceof Error ? e.message : undefined)
  }

  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html')
  return { blocks: htmlToBlocks(doc.body), warnings }
}
