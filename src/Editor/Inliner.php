<?php

namespace HansDeBoeck\Grapesjs\Editor;

use TijsVerkoyen\CssToInlineStyles\CssToInlineStyles;

/**
 * Zet de css van een ontwerp om naar style-attributen op de elementen zelf.
 *
 * Nodig omdat de meeste mailclients een `<style>`-blok negeren of wegstrippen. Gmail
 * doet dat bij doorgestuurde berichten, Outlook doet het met alles wat het niet kent.
 * Wat overleeft is `style="..."` op het element.
 *
 * De `<style>` blijft daarnaast staan: mediaqueries kunnen niet inline en zijn precies
 * wat een ontwerp op een telefoon leesbaar houdt bij de clients die ze wel lezen.
 */
class Inliner
{
    public function inline(string $html, string $css = ''): string
    {
        if (trim($html) === '') {
            return '';
        }

        $document = $this->alsVolledigDocument($html, $css);

        $geinlined = (new CssToInlineStyles)->convert($document, $css);

        return $this->metLeesbarePlaatshouders($this->zonderXmlKop($geinlined));
    }

    /**
     * Herstelt plaatshouders die in een url terechtkwamen.
     *
     * De omzetter laadt de html in een DOM en schrijft ze terug. Daarbij worden de
     * accolades in een `href` of `src` percent-gecodeerd: `{{tracking_url}}` komt eruit
     * als `%7B%7Btracking_url%7D%7D`. Dat is op zich correct gedrag voor een url, maar
     * het maakt de plaatshouder onherkenbaar, en dan staat er straks een knop in de mail
     * die naar letterlijk `%7B%7Btracking_url%7D%7D` linkt.
     *
     * Alleen de accolades rond een sleutel worden teruggezet, niets anders: wat verder
     * gecodeerd is, was waarschijnlijk met opzet gecodeerd.
     */
    private function metLeesbarePlaatshouders(string $html): string
    {
        return preg_replace(
            '/%7B%7B\s*([a-z0-9_]+)\s*%7D%7D/i',
            '{{$1}}',
            $html,
        ) ?? $html;
    }

    /**
     * De editor levert een fragment; de inliner wil een document.
     *
     * De meta-tags horen erbij te staan voor het naar buiten gaat: zonder charset
     * verminken accenten in sommige clients, en zonder viewport schaalt een telefoon
     * de mail weg.
     */
    private function alsVolledigDocument(string $html, string $css): string
    {
        if (str_contains($html, '<html')) {
            return $html;
        }

        return <<<HTML
            <!DOCTYPE html>
            <html>
            <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1">
            <meta http-equiv="X-UA-Compatible" content="IE=edge">
            <style type="text/css">{$css}</style>
            </head>
            <body>{$html}</body>
            </html>
            HTML;
    }

    /**
     * De omzetter zet er een xml-declaratie voor. Sommige mailclients tonen die
     * letterlijk bovenaan het bericht.
     */
    private function zonderXmlKop(string $html): string
    {
        return trim(preg_replace('/^<\?xml[^>]*\?>\s*/i', '', $html) ?? $html);
    }
}
