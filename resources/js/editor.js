import grapesjs from 'grapesjs'
import presetNewsletter from 'grapesjs-preset-newsletter'
import presetWebpage from 'grapesjs-preset-webpage'
import inlineStijl from './inline-stijl.js'

import '../css/editor.css'

/**
 * De bouwer.
 *
 * Alle instellingen komen uit `data-gjs-config` op de houder. Bewust geen inline
 * script met php-interpolatie erin: de inhoud die hier passeert is door een klant
 * ingetikt, en die hoort niet in een scripttag terecht te kunnen komen.
 */
const houder = document.querySelector('#gjs-editor')

if (houder) {
  start(houder, JSON.parse(houder.dataset.gjsConfig))
}

function start(houder, config) {
  const nieuwsbrief = config.modus === 'nieuwsbrief'

  const editor = grapesjs.init({
    container: houder,
    height: '100%',
    width: 'auto',
    fromElement: false,

    // Wij bewaren zelf, met de knop bovenaan. De ingebouwde opslag zou bij elke
    // wijziging posten, en dat is voor een sjabloon dat je in stukjes opbouwt geen
    // dienst maar een stroom halve versies.
    storageManager: false,

    assetManager: {
      upload: config.urls.uploaden,
      uploadName: 'bestanden',
      headers: { 'X-CSRF-TOKEN': config.token, Accept: 'application/json' },
      autoAdd: true,
    },

    // inlineStijl eerst: de presets en de blokken lezen hun html daarna al met de
    // parser die de style-attributen laat zoals ze zijn.
    plugins: [inlineStijl, nieuwsbrief ? presetNewsletter : presetWebpage],
    pluginsOpts: {
      [nieuwsbrief ? 'grapesjs-preset-newsletter' : 'grapesjs-preset-webpage']: {
        // De importknop laat iemand ruwe html plakken. Die html komt daarna wel door
        // de inliner, maar niet door een sanitizer; laat hem weg.
        modalImportTitle: 'Html importeren',
        showStylesOnChange: true,
      },
    },
  })

  if (config.project) {
    editor.loadProjectData(config.project)
  } else if (config.html) {
    // Een ontwerp dat de app zelf klaarzette. De styles staan er inline op, dus de
    // bouwer krijgt het terug zoals het bedoeld was.
    editor.setComponents(config.html)
  }

  voegBlokkenToe(editor, config.blokken)
  voegPlaatshoudersToe(editor, config.plaatshouders)
  koppelBewaarknop(editor, config)
}

/**
 * Blokken die de app meegeeft. Zo kan een verzendplatform zijn eigen bouwstenen
 * aanbieden zonder dat dit pakket weet wat een pakket is.
 */
function voegBlokkenToe(editor, blokken) {
  (blokken || []).forEach((blok) => {
    editor.Blocks.add(blok.id, {
      label: blok.label,
      content: blok.content,
      category: blok.category || 'Eigen blokken',
      attributes: blok.attributes || {},
      media: blok.media,
    })
  })
}

/**
 * Elke plaatshouder wordt een blok dat je in de tekst sleept. Dat is duidelijker dan
 * een lijst die je moet overtikken, en het voorkomt de typfout die pas opvalt als de
 * mail al vertrokken is.
 */
function voegPlaatshoudersToe(editor, plaatshouders) {
  (plaatshouders || []).forEach((plaatshouder) => {
    editor.Blocks.add(`plaatshouder-${plaatshouder.sleutel}`, {
      label: `<div style="font-size:.75rem;line-height:1.3">
                <strong>{{${plaatshouder.sleutel}}}</strong><br>
                <span style="opacity:.65">${escapeHtml(plaatshouder.uitleg)}</span>
              </div>`,
      content: `<span data-gjs-type="text">{{${plaatshouder.sleutel}}}</span>`,
      category: 'Plaatshouders',
    })
  })
}

function koppelBewaarknop(editor, config) {
  const knop = document.querySelector('[data-gjs-bewaren]')
  const status = document.querySelector('[data-gjs-status]')

  if (!knop) return

  const meld = (tekst) => {
    if (status) status.textContent = tekst
  }

  // Onbewaarde wijzigingen zichtbaar maken. Een bouwer waarin je een half uur werkt
  // hoort te tonen dat er nog iets openstaat.
  editor.on('update', () => meld('Niet bewaard'))

  knop.addEventListener('click', async () => {
    knop.disabled = true
    meld('Bewaren...')

    try {
      const antwoord = await fetch(config.urls.bewaren, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': config.token,
          Accept: 'application/json',
        },
        body: JSON.stringify({
          project: editor.getProjectData(),
          html: editor.getHtml(),
          css: editor.getCss(),
        }),
      })

      if (!antwoord.ok) throw new Error(`HTTP ${antwoord.status}`)

      const resultaat = await antwoord.json()
      const onbekend = resultaat.onbekende_plaatshouders || []

      meld(
        onbekend.length
          ? `Bewaard, maar onbekend: ${onbekend.map((s) => `{{${s}}}`).join(', ')}`
          : 'Bewaard',
      )
    } catch (fout) {
      meld(`Niet bewaard: ${fout.message}`)
    } finally {
      knop.disabled = false
    }
  })
}

function escapeHtml(tekst) {
  const div = document.createElement('div')
  div.textContent = tekst == null ? '' : String(tekst)

  return div.innerHTML
}
