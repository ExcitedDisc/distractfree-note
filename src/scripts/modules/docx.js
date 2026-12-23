// Word export: turns the note's DOM into the files of a .docx package. No library.
const x = (s) => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u200b]/g, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"'
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const FMT = { B: 'b', STRONG: 'b', I: 'i', EM: 'i', S: 'strike', STRIKE: 'strike', DEL: 'strike', MARK: 'mark', U: 'u', CODE: 'code' }
const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif' }

// getImage(id) resolves to { blob, w, h } or null; codeText(pre) returns a code block's text.
export const docxFiles = async (root, { title, codeText, getImage }) => {
  const rels = [], media = [], nums = [], images = new Map()
  for (const el of root.querySelectorAll('img[data-img]')) {
    const im = getImage && !images.has(el.dataset.img) ? await getImage(el.dataset.img) : null
    if (!im || !EXT[im.blob.type]) continue
    const name = `image${media.length + 1}.${EXT[im.blob.type]}`
    media.push({ name: 'word/media/' + name, data: new Uint8Array(await im.blob.arrayBuffer()) })
    rels.push(`<Relationship Id="rI${media.length}" Type="${REL}/image" Target="media/${name}"/>`)
    images.set(el.dataset.img, { rid: 'rI' + media.length, w: im.w, h: im.h })
  }

  const run = (t, f) => {
    if (!t) return ''
    const pr = (f.link ? '<w:rStyle w:val="Hyperlink"/>' : '') + (f.code ? '<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/>' : '') + (f.b ? '<w:b/>' : '') + (f.i ? '<w:i/>' : '') + (f.strike ? '<w:strike/>' : '') + (f.mark ? '<w:highlight w:val="yellow"/>' : '') + (f.u ? '<w:u w:val="single"/>' : '')
    return `<w:r>${pr ? `<w:rPr>${pr}</w:rPr>` : ''}<w:t xml:space="preserve">${x(t)}</w:t></w:r>`
  }
  let pid = 0
  const picture = (el) => {
    const im = images.get(el.dataset.img)
    if (!im) return run(el.alt ? `[Image: ${el.alt}]` : '[Image]', {})
    const share = Math.min(1, (+el.dataset.w || 100) / 100), max = 5486400 * share, cx = Math.round(Math.min(im.w * 9525, max)), cy = Math.round(cx * im.h / im.w), id = ++pid
    return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="Image ${id}" descr="${x(el.alt || '')}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${id}" name="Image ${id}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${im.rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`
  }
  const inline = (n, f = {}) => [...n.childNodes].map((c) => {
    if (c.nodeType === 3) return run(c.data.replace(/\n/g, ' '), f)
    if (c.nodeType !== 1 || c.tagName === 'UL' || c.tagName === 'OL') return ''
    if (c.tagName === 'BR') return c.nextSibling ? '<w:r><w:br/></w:r>' : ''
    if (c.tagName === 'IMG') return picture(c)
    if (c.classList.contains('math')) return run(c.dataset.tex || '', { ...f, i: true })
    if (c.tagName === 'A' && /^(https?:|mailto:)/i.test(c.getAttribute('href') || '')) {
      rels.push(`<Relationship Id="rL${rels.length}" Type="${REL}/hyperlink" Target="${x(c.getAttribute('href'))}" TargetMode="External"/>`)
      return `<w:hyperlink r:id="rL${rels.length - 1}">${inline(c, { ...f, link: true })}</w:hyperlink>`
    }
    return inline(c, FMT[c.tagName] ? { ...f, [FMT[c.tagName]]: true } : f)
  }).join('')
  const para = (body, pr = '') => `<w:p>${pr ? `<w:pPr>${pr}</w:pPr>` : ''}${body}</w:p>`
  const style = (s) => `<w:pStyle w:val="${s}"/>`

  const list = (el, depth) => {
    const task = el.classList.contains('task'), ol = el.tagName === 'OL', lvl = Math.min(depth, 8)
    let num = 1
    if (ol) { nums.push(1); num = nums.length + 1 }
    return [...el.children].map((c) => {
      if (c.tagName === 'UL' || c.tagName === 'OL') return list(c, depth + 1)
      const nested = [...c.children].filter((s) => s.tagName === 'UL' || s.tagName === 'OL').map((s) => list(s, depth + 1)).join('')
      const pr = task ? `<w:ind w:left="${360 * (depth + 1)}" w:hanging="360"/>` : `<w:numPr><w:ilvl w:val="${lvl}"/><w:numId w:val="${num}"/></w:numPr>`
      return para((task ? run(c.dataset.checked === 'true' ? '☑ ' : '☐ ', {}) : '') + inline(c), style('ListParagraph') + pr) + nested
    }).join('')
  }
  const table = (t) => {
    const n = Math.max(...[...t.rows].map((r) => r.cells.length)), w = Math.floor(9000 / n)
    const edge = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((e) => `<w:${e} w:val="single" w:sz="4" w:space="0" w:color="BFBFBF"/>`).join('')
    const rows = [...t.rows].map((r) => `<w:tr>${Array.from({ length: n }, (_, i) => {
      const c = r.cells[i], a = { c: 'center', r: 'right' }[c?.dataset.a]
      return `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${c?.tagName === 'TH' ? '<w:shd w:val="clear" w:color="auto" w:fill="F2F2F2"/>' : ''}</w:tcPr>${para(c ? inline(c, { b: c.tagName === 'TH' }) : '', a ? `<w:jc w:val="${a}"/>` : '')}</w:tc>`
    }).join('')}</w:tr>`).join('')
    return `<w:tbl><w:tblPr><w:tblW w:w="${w * n}" w:type="dxa"/><w:tblBorders>${edge}</w:tblBorders></w:tblPr><w:tblGrid>${`<w:gridCol w:w="${w}"/>`.repeat(n)}</w:tblGrid>${rows}</w:tbl>${para('')}`
  }
  const block = (el) => {
    if (el.nodeType === 3) return el.data.trim() ? para(run(el.data, {})) : ''
    if (el.nodeType !== 1 || 'toc' in el.dataset) return ''
    const t = el.tagName
    if (/^H[1-3]$/.test(t)) return para(inline(el), style('Heading' + t[1]))
    if (t === 'UL' || t === 'OL') return list(el, 0)
    if (t === 'TABLE') return table(el)
    if (t === 'HR') return para('', '<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="BFBFBF"/></w:pBdr>')
    if (t === 'PRE') return codeText(el).split('\n').map((l) => para(run(l, { code: true }), style('Code'))).join('')
    if (t === 'BLOCKQUOTE') return para((el.dataset.callout ? run(el.dataset.callout[0].toUpperCase() + el.dataset.callout.slice(1) + ': ', { b: true }) : '') + inline(el), style('Quote'))
    if (el.classList.contains('tog')) { const [head, ...rest] = el.children; return (head ? para(inline(head, { b: true })) : '') + rest.map(block).join('') }
    if (t === 'DIV') return [...el.childNodes].map(block).join('')
    return para(inline(el))
  }

  const body = [...root.childNodes].map(block).join('')
  const level = (i, fmt, text) => `<w:lvl w:ilvl="${i}"><w:start w:val="1"/><w:numFmt w:val="${fmt}"/><w:lvlText w:val="${text}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${360 * (i + 1)}" w:hanging="360"/></w:pPr></w:lvl>`
  const levels = (f) => Array.from({ length: 9 }, (_, i) => f(i)).join('')
  const pStyle = (id, name, pr, rpr) => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/><w:pPr>${pr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`
  const heading = (n, sz) => pStyle('Heading' + n, 'heading ' + n, `<w:keepNext/><w:spacing w:before="240" w:after="80"/><w:outlineLvl w:val="${n - 1}"/>`, `<w:b/><w:sz w:val="${sz}"/>`)
  return [
    { name: '[Content_Types].xml', text: `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/><Default Extension="gif" ContentType="image/gif"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>` },
    { name: '_rels/.rels', text: `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="${REL}/officeDocument" Target="word/document.xml"/><Relationship Id="r2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>` },
    { name: 'docProps/core.xml', text: `${HEAD}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${x(title)}</dc:title></cp:coreProperties>` },
    { name: 'word/document.xml', text: `${HEAD}<w:document ${NS}><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>` },
    { name: 'word/_rels/document.xml.rels', text: `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rS" Type="${REL}/styles" Target="styles.xml"/><Relationship Id="rN" Type="${REL}/numbering" Target="numbering.xml"/>${rels.join('')}</Relationships>` },
    { name: 'word/styles.xml', text: `${HEAD}<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>${heading(1, 36)}${heading(2, 28)}${heading(3, 24)}${pStyle('ListParagraph', 'List Paragraph', '<w:spacing w:after="40"/>', '')}${pStyle('Quote', 'Quote', '<w:pBdr><w:left w:val="single" w:sz="18" w:space="10" w:color="BFBFBF"/></w:pBdr><w:ind w:left="360"/>', '<w:color w:val="555555"/>')}${pStyle('Code', 'Code', '<w:shd w:val="clear" w:color="auto" w:fill="F5F5F5"/><w:spacing w:after="0" w:line="240" w:lineRule="auto"/>', '<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/><w:sz w:val="19"/>')}<w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="0563C1"/><w:u w:val="single"/></w:rPr></w:style></w:styles>` },
    { name: 'word/numbering.xml', text: `${HEAD}<w:numbering ${NS}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/>${levels((i) => level(i, 'bullet', ['•', '◦', '▪'][i % 3]))}</w:abstractNum><w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="hybridMultilevel"/>${levels((i) => level(i, ['decimal', 'lowerLetter', 'lowerRoman'][i % 3], `%${i + 1}.`))}</w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>${nums.map((_, k) => `<w:num w:numId="${k + 2}"><w:abstractNumId w:val="1"/>${levels((i) => `<w:lvlOverride w:ilvl="${i}"><w:startOverride w:val="1"/></w:lvlOverride>`)}</w:num>`).join('')}</w:numbering>` },
    ...media,
  ]
}
