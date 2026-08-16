<?php

namespace HansDeBoeck\Grapesjs\Concerns;

use HansDeBoeck\Grapesjs\Editor\Inliner;

/**
 * Maakt een model bewerkbaar met de GrapesJS-editor.
 *
 * Het model heeft twee kolommen nodig:
 *
 *   gjs_data  json  het project van de editor, om later verder te bewerken
 *   html      text  de geinlinede html, om te versturen
 *
 * Waarom allebei: het project is het bronbestand en is onleesbaar voor een mailclient;
 * de html is wat er verstuurd wordt en is niet meer te bewerken. Alleen de html bewaren
 * betekent dat een verzender zijn ontwerp nooit meer kan aanpassen.
 */
trait Ontwerpbaar
{
    /**
     * De modus voor dit model: 'nieuwsbrief' of 'pagina'.
     *
     * Overschrijf dit wanneer een model iets anders wil dan de standaard uit de config.
     */
    public function grapesjsModus(): string
    {
        return config('grapesjs.modus', 'nieuwsbrief');
    }

    /**
     * De blokken die dit model in de bouwer aanbiedt, boven op de standaardblokken.
     *
     * Zo kan een app zijn eigen bouwstenen meegeven, bijvoorbeeld een statusbalk of een
     * trackingknop, zonder dat dit pakket iets over die app hoeft te weten.
     *
     * @return list<array{id: string, label: string, content: string, category?: string}>
     */
    public function grapesjsBlokken(): array
    {
        return [];
    }

    /**
     * De plaatshouders die in dit ontwerp gebruikt mogen worden, als
     * `sleutel => uitleg`. De bouwer toont ze; de renderer vervangt precies deze en
     * niets anders.
     *
     * @return array<string, string>
     */
    public function grapesjsPlaatshouders(): array
    {
        return [];
    }

    /** De titel bovenaan de editor. */
    public function grapesjsTitel(): string
    {
        return $this->naam ?? $this->name ?? class_basename($this);
    }

    /** Waar de editor naar terugkeert met de knop Sluiten. */
    public function grapesjsTerugUrl(): ?string
    {
        return null;
    }

    /**
     * Slaat op wat de editor stuurde.
     *
     * De html wordt hier meteen geinlined: dat is een bewerking op het eindproduct en
     * niet iets wat een mailclient nog voor ons doet. Zo staat in de kolom `html`
     * altijd wat er ook echt verstuurd wordt.
     *
     * @param  array{project?: array, html?: string, css?: string}  $gegevens
     */
    public function bewaarOntwerp(array $gegevens): static
    {
        $this->gjs_data = $gegevens['project'] ?? [];

        $this->html = $this->grapesjsModus() === 'nieuwsbrief'
            ? app(Inliner::class)->inline($gegevens['html'] ?? '', $gegevens['css'] ?? '')
            : ($gegevens['html'] ?? '');

        $this->save();

        return $this;
    }

    /** Of er al iets ontworpen is. */
    public function heeftOntwerp(): bool
    {
        return filled($this->html);
    }
}
