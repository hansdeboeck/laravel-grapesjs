<?php

namespace HansDeBoeck\Grapesjs;

use HansDeBoeck\Grapesjs\Editor\Inliner;
use HansDeBoeck\Grapesjs\Editor\Ontwerpregister;
use HansDeBoeck\Grapesjs\Editor\Plaatshouders;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

class GrapesjsServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->mergeConfigFrom(__DIR__.'/../config/grapesjs.php', 'grapesjs');

        $this->app->singleton(Inliner::class);
        $this->app->singleton(Plaatshouders::class);
        $this->app->singleton(Ontwerpregister::class);
    }

    public function boot(): void
    {
        $this->loadViewsFrom(__DIR__.'/../resources/views', 'grapesjs');
        $this->registreerRoutes();

        $this->publishes([
            __DIR__.'/../config/grapesjs.php' => config_path('grapesjs.php'),
        ], 'grapesjs-config');

        /*
         * De gebouwde editor. Publiceren met --force na een update van het pakket;
         * zonder dat blijft de oude bundel staan en zoekt niemand waarom een nieuw
         * blok niet verschijnt.
         */
        $this->publishes([
            __DIR__.'/../dist' => public_path('vendor/grapesjs'),
        ], 'grapesjs-assets');

        $this->publishes([
            __DIR__.'/../resources/views' => resource_path('views/vendor/grapesjs'),
        ], 'grapesjs-views');
    }

    /**
     * De editor-routes.
     *
     * Domein en middleware komen uit de config van de app: in een multitenant-app horen ze
     * op dezelfde host als het beheerscherm, achter dezelfde middleware die de organisatie
     * vastzet. Het pakket bepaalt dat niet.
     */
    private function registreerRoutes(): void
    {
        Route::group([
            'domain' => config('grapesjs.routes.domein'),
            'prefix' => config('grapesjs.routes.prefix', 'grapesjs'),
            'middleware' => config('grapesjs.routes.middleware', ['web', 'auth']),
        ], function (): void {
            $this->loadRoutesFrom(__DIR__.'/routes/grapesjs.php');
        });
    }
}
