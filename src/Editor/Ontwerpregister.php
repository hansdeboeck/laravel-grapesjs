<?php

namespace HansDeBoeck\Grapesjs\Editor;

use Illuminate\Database\Eloquent\Model;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Welke modellen met de editor bewerkt mogen worden.
 *
 * De url bevat een **soortnaam**, niet een klassenaam. Zou de klassenaam in de url staan,
 * dan kiest de bezoeker welke klasse er geladen wordt, en dat is geen keuze die je aan de
 * bezoeker geeft. Deze lijst is de witte lijst.
 *
 * De app registreert zijn soorten in een service provider:
 *
 *     app(Ontwerpregister::class)->registreer(
 *         'mailsjabloon',
 *         Mailsjabloon::class,
 *         fn (Mailsjabloon $sjabloon) => Gate::authorize('bewerk', $sjabloon),
 *     );
 *
 * De derde parameter is de autorisatiecontrole. Het pakket weet niets van de rechten van
 * de app, dus het pakket beslist er ook niets over: het roept alleen aan wat de app
 * meegaf. Wordt er niets meegegeven, dan is de route-middleware de enige bescherming, en
 * dat is bijna nooit genoeg.
 */
class Ontwerpregister
{
    /** @var array<string, array{klasse: class-string<Model>, controle: ?callable}> */
    private array $soorten = [];

    /**
     * @param  class-string<Model>  $klasse
     * @param  (callable(Model): void)|null  $controle
     */
    public function registreer(string $soort, string $klasse, ?callable $controle = null): static
    {
        $this->soorten[$soort] = ['klasse' => $klasse, 'controle' => $controle];

        return $this;
    }

    public function kent(string $soort): bool
    {
        return array_key_exists($soort, $this->soorten);
    }

    /**
     * Haalt het model op en laat de app beslissen of dit mag.
     *
     * Een onbekende soort geeft 404 en geen 500: de url is bezoekersinvoer.
     */
    public function vind(string $soort, string $sleutel): Model
    {
        if (! $this->kent($soort)) {
            throw new NotFoundHttpException("Onbekende ontwerpsoort [{$soort}].");
        }

        $klasse = $this->soorten[$soort]['klasse'];

        /*
         * findOrFail respecteert de global scopes van het model. In een multitenant-app is
         * dat precies wat de isolatie doet: een sleutel van een andere organisatie geeft
         * hier 404, nog voor de autorisatiecontrole iets te zeggen heeft.
         */
        $model = $klasse::query()->findOrFail($sleutel);

        if ($controle = $this->soorten[$soort]['controle']) {
            $controle($model);
        }

        return $model;
    }
}
