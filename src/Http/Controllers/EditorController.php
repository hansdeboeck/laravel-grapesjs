<?php

namespace HansDeBoeck\Grapesjs\Http\Controllers;

use HansDeBoeck\Grapesjs\Editor\Ontwerpregister;
use HansDeBoeck\Grapesjs\Editor\Plaatshouders;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\View\View;

class EditorController extends Controller
{
    public function __construct(
        private readonly Ontwerpregister $register,
        private readonly Plaatshouders $plaatshouders,
    ) {}

    public function bewerk(string $soort, string $sleutel): View
    {
        $model = $this->register->vind($soort, $sleutel);

        return view('grapesjs::editor', [
            'titel' => $model->grapesjsTitel(),
            'terugUrl' => $model->grapesjsTerugUrl(),
            'config' => $this->configVoor($soort, $sleutel, $model),
        ]);
    }

    public function bewaar(Request $request, string $soort, string $sleutel): JsonResponse
    {
        $model = $this->register->vind($soort, $sleutel);

        $gegevens = $request->validate([
            'project' => ['nullable', 'array'],
            'html' => ['nullable', 'string'],
            'css' => ['nullable', 'string'],
        ]);

        $model->bewaarOntwerp($gegevens);

        return response()->json([
            'bewaard' => true,
            // De bouwer waarschuwt de gebruiker over plaatshouders die nooit ingevuld raken.
            'onbekende_plaatshouders' => $this->plaatshouders->onbekendeIn(
                $gegevens['html'] ?? '',
                $model->grapesjsPlaatshouders(),
            ),
        ]);
    }

    /**
     * Afbeelding uit de editor opslaan.
     *
     * De validatie staat op `image`, niet op de mimetype uit de aanvraag: die is door de
     * client gekozen. `image` laat Laravel het bestand zelf inspecteren.
     */
    public function uploadAfbeelding(Request $request, string $soort, string $sleutel): JsonResponse
    {
        $this->register->vind($soort, $sleutel);

        $request->validate([
            'bestanden' => ['required', 'array', 'max:20'],
            'bestanden.*' => ['required', 'image', 'max:'.config('grapesjs.uploads.max_kb', 2048)],
        ]);

        $schijf = config('grapesjs.uploads.schijf', 'public');
        $map = trim((string) config('grapesjs.uploads.map', 'grapesjs'), '/');

        $urls = collect($request->file('bestanden'))
            ->map(function ($bestand) use ($schijf, $map): array {
                /*
                 * Zelf een naam kiezen. De naam van de bezoeker kan padtekens, een dubbele
                 * extensie of gewoon de naam van een bestaand bestand bevatten.
                 */
                $naam = Str::ulid().'.'.$bestand->extension();

                $pad = $bestand->storeAs($map, $naam, ['disk' => $schijf]);

                return [
                    'type' => 'image',
                    'src' => Storage::disk($schijf)->url($pad),
                    'name' => $naam,
                ];
            })
            ->all();

        // GrapesJS verwacht de geuploade assets onder de sleutel `data`.
        return response()->json(['data' => $urls]);
    }

    /**
     * Alles wat de bouwer in de browser nodig heeft.
     *
     * @return array<string, mixed>
     */
    private function configVoor(string $soort, string $sleutel, Model $model): array
    {
        return [
            'modus' => $model->grapesjsModus(),
            'project' => $model->gjs_data ?: null,
            /*
             * Terugval voor een ontwerp dat niet uit de bouwer komt, bijvoorbeeld een
             * standaardsjabloon dat de app bij de registratie heeft klaargezet. Zonder
             * dit opent zo'n sjabloon leeg, en denkt de gebruiker dat hij het kwijt is.
             */
            'html' => $model->gjs_data ? null : ($model->html ?: null),
            'blokken' => $model->grapesjsBlokken(),
            'plaatshouders' => collect($model->grapesjsPlaatshouders())
                ->map(fn (string $uitleg, string $sleutel): array => [
                    'sleutel' => $sleutel,
                    'uitleg' => $uitleg,
                ])
                ->values()
                ->all(),
            'urls' => [
                'bewaren' => route('grapesjs.bewaar', [$soort, $sleutel]),
                'uploaden' => route('grapesjs.upload', [$soort, $sleutel]),
            ],
            'token' => csrf_token(),
        ];
    }
}
