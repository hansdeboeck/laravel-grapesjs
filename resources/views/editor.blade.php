{{--
    De editor. Een kale, schermvullende pagina: GrapesJS wil de hele hoogte en een eigen
    scrollgedrag, en dat verdraagt zich slecht met de chrome van een beheerscherm.

    Alles wat de bouwer moet weten komt als json in een data-attribuut. Bewust geen
    inline script met interpolatie: dan zou de inhoud van een klant in een scripttag
    belanden, en dat is een gat dat je nooit meer dichtkrijgt.
--}}
<!DOCTYPE html>
<html lang="nl" class="h-full">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ $titel }}</title>
    <link rel="stylesheet" href="{{ asset(config('grapesjs.assets.css')) }}">
    <style>
        html, body { height: 100%; margin: 0; font-family: ui-sans-serif, system-ui, sans-serif; }
        .gjs-kop {
            display: flex; align-items: center; justify-content: space-between; gap: 1rem;
            height: 3.25rem; padding: 0 1rem; background: #111827; color: #fff; font-size: .875rem;
        }
        .gjs-kop a, .gjs-kop button {
            font: inherit; border-radius: .5rem; padding: .375rem .75rem; cursor: pointer;
            border: 1px solid rgba(255,255,255,.2); background: transparent; color: #e5e7eb;
            text-decoration: none;
        }
        .gjs-kop button.primair { background: #fff; color: #111827; border-color: #fff; font-weight: 500; }
        .gjs-kop .status { color: #9ca3af; font-size: .8125rem; }
        #gjs-editor { height: calc(100% - 3.25rem); }
    </style>
</head>
<body>
    <div class="gjs-kop">
        <span>{{ $titel }}</span>
        <div style="display:flex;align-items:center;gap:.75rem">
            <span class="status" data-gjs-status></span>
            @if ($terugUrl)
                <a href="{{ $terugUrl }}">Sluiten</a>
            @endif
            <button type="button" class="primair" data-gjs-bewaren>Bewaren</button>
        </div>
    </div>

    <div id="gjs-editor"
         data-gjs-config="{{ json_encode($config, JSON_THROW_ON_ERROR) }}"></div>

    <script src="{{ asset(config('grapesjs.assets.js')) }}"></script>
</body>
</html>
