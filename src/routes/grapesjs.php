<?php

use HansDeBoeck\Grapesjs\Http\Controllers\EditorController;
use Illuminate\Support\Facades\Route;

Route::controller(EditorController::class)->group(function (): void {
    Route::get('{soort}/{sleutel}', 'bewerk')->name('grapesjs.bewerk');
    Route::put('{soort}/{sleutel}', 'bewaar')->name('grapesjs.bewaar');
    Route::post('{soort}/{sleutel}/afbeeldingen', 'uploadAfbeelding')->name('grapesjs.upload');
});
