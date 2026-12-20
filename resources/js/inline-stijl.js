/**
 * Style-attributen lezen zoals ze er staan.
 *
 * Sinds GrapesJS 0.23.9 gaat een style-attribuut (uit geplakte html, een sjabloon
 * of een blok) door de css-parser van de browser. Die splitst elke shorthand in
 * longhands met `initial` erbij en zet kleuren om naar rgb(): `padding: 12px 20px`
 * wordt vier regels, `text-decoration: none` wordt `text-decoration-line: none`
 * met drie keer `initial`. Mailclients als Outlook kennen een deel daarvan niet,
 * en dan staat er opeens een onderlijnde knop in de mail.
 *
 * Deze plugin zet de parser van voor 0.23.9 terug: de declaraties blijven zoals ze
 * geschreven zijn. Een puntkomma binnen url(...) of tussen aanhalingstekens splitst
 * niet (dat is de fix uit 0.23.9, die blijft).
 */
export function leesStijl(str) {
  const result = {}
  let tekst = String(str || '')

  // Commentaar eruit.
  while (tekst.indexOf('/*') >= 0) {
    const start = tekst.indexOf('/*')
    const einde = tekst.indexOf('*/')
    tekst = tekst.replace(tekst.slice(start, einde > -1 ? einde + 2 : undefined), '')
  }

  for (const declaratie of splits(tekst)) {
    const stuk = declaratie.trim()
    if (!stuk) continue

    const delen = stuk.split(':')
    const sleutel = delen[0].trim()
    const waarde = delen.slice(1).join(':').trim()

    // Dezelfde eigenschap twee keer: GrapesJS bewaart dan een lijst.
    if (result[sleutel]) {
      result[sleutel] = [].concat(result[sleutel], waarde)
    } else {
      result[sleutel] = waarde
    }
  }

  return result
}

function splits(tekst) {
  const declaraties = []
  let quote = ''
  let diepte = 0
  let start = 0

  for (let i = 0; i < tekst.length; i++) {
    const teken = tekst[i]

    if (quote) {
      if (teken === '\\') i++
      else if (teken === quote) quote = ''
    } else if (teken === '"' || teken === "'") {
      quote = teken
    } else if (teken === '(') {
      diepte++
    } else if (teken === ')') {
      if (diepte) diepte--
    } else if (teken === ';' && !diepte) {
      declaraties.push(tekst.slice(start, i))
      start = i + 1
    }
  }

  declaraties.push(tekst.slice(start))

  return declaraties
}

export default function inlineStijl(editor) {
  editor.Parser.parseStyle = leesStijl
}
