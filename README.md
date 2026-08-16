# laravel-grapesjs

GrapesJS voor Laravel, met een e-mailmodus die geinlinede html oplevert.

Branch `5.x` is een herschrijving: Laravel 12/13, Vite in plaats van laravel-mix, de actuele
GrapesJS, en een nieuwsbriefmodus naast de gewone paginamodus. Wie op Laravel 8 met
laravel-mix zit, blijft op `4.x`.

## Waarom een e-mailmodus

Html voor een webpagina en html voor een mail zijn niet hetzelfde. Een mailclient negeert of
strandt op een `<style>`-blok: Gmail strippt het bij doorsturen, Outlook rendert met Word.
Wat overleeft is `style="..."` op het element zelf, en een opbouw in tabellen.

Daarom levert de nieuwsbriefmodus:

- `grapesjs-preset-newsletter` als blokkenset, dus table-based opbouw;
- bij het opslaan een **geinlinede** html, via `tijsverkoyen/css-to-inline-styles`;
- het `<style>`-blok blijft daarnaast staan, want mediaqueries kunnen niet inline en zijn
  precies wat een ontwerp op een telefoon leesbaar houdt.

## Installatie

```bash
composer require hansdeboeck/laravel-grapesjs
php artisan vendor:publish --tag=grapesjs-config
php artisan vendor:publish --tag=grapesjs-assets
```

Publiceer de assets opnieuw met `--force` na elke update van het pakket; zonder dat blijft de
oude bundel in `public/vendor/grapesjs` staan.

## Een model bewerkbaar maken

Het model heeft twee kolommen nodig:

```php
$table->json('gjs_data')->nullable();   // het project van de editor, om verder te bewerken
$table->text('html')->nullable();       // de geinlinede html, om te versturen
```

Allebei, en niet enkel de html: het project is het bronbestand en is onleesbaar voor een
mailclient, de html is wat verstuurd wordt en is niet meer te bewerken. Wie alleen de html
bewaart, neemt de klant het recht af om zijn ontwerp ooit nog aan te passen.

```php
use HansDeBoeck\Grapesjs\Concerns\Ontwerpbaar;

class Mailsjabloon extends Model
{
    use Ontwerpbaar;

    protected function casts(): array
    {
        return ['gjs_data' => 'array'];
    }

    public function grapesjsTitel(): string
    {
        return $this->naam;
    }

    public function grapesjsTerugUrl(): ?string
    {
        return route('mailsjablonen.show', $this);
    }

    /** @return array<string, string> */
    public function grapesjsPlaatshouders(): array
    {
        return [
            'ontvanger_naam' => 'De naam van de ontvanger',
            'trackingcode'   => 'De trackingcode van het pakket',
        ];
    }

    /** @return list<array{id: string, label: string, content: string, category?: string}> */
    public function grapesjsBlokken(): array
    {
        return [[
            'id' => 'trackingknop',
            'label' => 'Trackingknop',
            'category' => 'Verzending',
            'content' => '<a href="{{tracking_url}}" style="...">Volg mijn pakket</a>',
        ]];
    }
}
```

## Registreren

Het pakket weet niets van de modellen of de rechten van de app, dus het beslist er ook niets
over. De app registreert wat bewerkbaar is en hoe de toegang gecontroleerd wordt:

```php
use HansDeBoeck\Grapesjs\Editor\Ontwerpregister;

app(Ontwerpregister::class)->registreer(
    'mailsjabloon',
    Mailsjabloon::class,
    fn (Mailsjabloon $sjabloon) => Gate::authorize('bewerk', $sjabloon),
);
```

De url bevat de **soortnaam**, niet de klassenaam: anders kiest de bezoeker welke klasse er
geladen wordt. Deze registratie is de witte lijst.

Daarna is de editor bereikbaar op `route('grapesjs.bewerk', ['mailsjabloon', $sjabloon->id])`.

## Plaatshouders

Plaatshouders zijn `{{sleutel}}` en worden vervangen met een strikte witte lijst, **nooit via
Blade of een andere template-engine**. Inhoud die een gebruiker heeft ingetikt en die daarna
door een engine gaat, maakt van een beheerdersaccount het recht om code uit te voeren op de
server. Dat is waarom `Editor\Plaatshouders` bestaat.

```php
app(Plaatshouders::class)->vervang($sjabloon->html, [
    'ontvanger_naam' => $verzending->ontvanger_naam,
    'trackingcode'   => $pakket->trackingcode,
]);
```

Wat niet op de lijst staat, blijft letterlijk staan. Dat is opzet: een typfout hoort zichtbaar
te zijn in de proefmail, niet stil te verdwijnen. `onbekendeIn()` geeft die typfouten terug,
en de bouwer toont ze bij het bewaren.

## Config

`config/grapesjs.php`:

| Sleutel | Betekenis |
|---|---|
| `modus` | `nieuwsbrief` of `pagina`; een model overschrijft dit met `grapesjsModus()` |
| `routes.domein` | Host voor de editor-routes; `null` in een app met een enkele host |
| `routes.prefix` | Url-prefix, standaard `grapesjs` |
| `routes.middleware` | Minstens `web` en `auth`; in een multitenant-app ook wat de tenant vastzet |
| `assets.js` / `assets.css` | Pad naar de gepubliceerde bundel |
| `uploads.schijf` / `map` / `max_kb` | Waar afbeeldingen uit de editor terechtkomen; de schijf moet publiek zijn |

## Ontwikkelen

```bash
npm install
npm run build
```

De bundel in `dist/` hoort in de repo: hij wordt naar de public-map van de app gepubliceerd,
en die app hoeft niets aan zijn eigen build te veranderen.
