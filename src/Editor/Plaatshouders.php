<?php

namespace HansDeBoeck\Grapesjs\Editor;

/**
 * Vervangt plaatshouders in een ontwerp.
 *
 * **Strikt op een witte lijst, en nooit via een template-engine.** De inhoud van een
 * ontwerp is door een gebruiker ingetikt. Zou die inhoud door Blade gaan, dan is een
 * beheerdersaccount opeens het recht om code uit te voeren op de server; dat is server
 * side template injection, en het is precies de reden dat deze klasse bestaat in plaats
 * van een `Blade::render()`.
 *
 * Wat niet op de lijst staat, blijft letterlijk staan. Dat is opzet: een typfout in een
 * plaatshouder hoort zichtbaar te zijn in de proefmail, niet stil te verdwijnen.
 *
 * De waarden worden ge-escapet voor ze in de html komen. Een ontvangernaam met een
 * `<` erin is zeldzaam maar niet onmogelijk, en het is de aanvaller die hem kiest.
 */
class Plaatshouders
{
    /** Het patroon: {{sleutel}}, met spaties errond toegestaan. */
    private const PATROON = '/\{\{\s*([a-z0-9_]+)\s*\}\}/i';

    /**
     * @param  array<string, string|null>  $waarden  sleutel => waarde
     */
    public function vervang(string $html, array $waarden): string
    {
        if (trim($html) === '') {
            return '';
        }

        return preg_replace_callback(
            self::PATROON,
            function (array $treffer) use ($waarden): string {
                $sleutel = mb_strtolower($treffer[1]);

                // Niet op de lijst: laat de plaatshouder staan zoals hij er stond.
                if (! array_key_exists($sleutel, $waarden)) {
                    return $treffer[0];
                }

                return e((string) ($waarden[$sleutel] ?? ''));
            },
            $html,
        ) ?? $html;
    }

    /**
     * Dezelfde vervanging voor platte tekst, bijvoorbeeld een onderwerpregel.
     *
     * Hier wordt niet ge-escapet: een onderwerp is geen html, en `&amp;` in de
     * onderwerpregel van een mail leest als een fout.
     *
     * @param  array<string, string|null>  $waarden
     */
    public function vervangInTekst(string $tekst, array $waarden): string
    {
        return preg_replace_callback(
            self::PATROON,
            function (array $treffer) use ($waarden): string {
                $sleutel = mb_strtolower($treffer[1]);

                return array_key_exists($sleutel, $waarden)
                    ? (string) ($waarden[$sleutel] ?? '')
                    : $treffer[0];
            },
            $tekst,
        ) ?? $tekst;
    }

    /**
     * De plaatshouders die in dit ontwerp voorkomen maar niet op de witte lijst staan.
     *
     * Voor een waarschuwing in het scherm: beter dat een verzender het ziet voor hij
     * duizend mails stuurt met `{{ordernumer}}` erin.
     *
     * @param  array<string, string>  $toegestaan
     * @return list<string>
     */
    public function onbekendeIn(string $html, array $toegestaan): array
    {
        preg_match_all(self::PATROON, $html, $treffers);

        return collect($treffers[1] ?? [])
            ->map(fn (string $sleutel): string => mb_strtolower($sleutel))
            ->unique()
            ->reject(fn (string $sleutel): bool => array_key_exists($sleutel, $toegestaan))
            ->values()
            ->all();
    }
}
