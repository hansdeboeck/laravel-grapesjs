import { cpSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import browserslist from 'browserslist';
import { browserslistToTargets, transform } from 'lightningcss';
import * as sass from 'sass';
import { defineConfig } from 'vite';

/*
 | The editor is one script and one stylesheet that Laravel publishes from
 | dist/ to public/vendor/laravel-grapesjs (tag "public"):
 |
 | - dist/assets/editor.js and editor.css, loaded with a plain <script> and <link>
 | - dist/svg: the icons of the image editor
 |
 | npm run prod builds it, npm run watch rebuilds on every change.
 */

const root = dirname(fileURLToPath(import.meta.url));

// Copy the svg icons of the image editor next to the build. GrapesJS 0.21.2
// dropped its icon font (dist/fonts), its css no longer references one.
const copyStatic = () => ({
    name: 'laravel-grapesjs-static',
    apply: 'build',
    writeBundle() {
        cpSync(join(root, 'src/resources/js/plugins/image-editor/svg'), join(root, 'dist/svg'), { recursive: true });
    },
});

// Resolve `@import 'package'` and `@import 'package/file'` from node_modules,
// with the "sass" or "style" field of the package, as webpack did.
const packageImporter = {
    findFileUrl(url) {
        if (url.startsWith('.') || url.startsWith('/') || url.includes(':')) return null;

        const parts = url.split('/');
        const name = url.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
        const rest = url.slice(name.length + 1);
        const dir = join(root, 'node_modules', name);

        if (rest) return pathToFileURL(join(dir, rest));

        const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
        const file = pkg.sass || pkg.style;

        return file ? pathToFileURL(join(dir, file)) : null;
    },
};

// Build dist/assets/editor.css with Sass. The url()s stay as they are, so the
// css keeps them as written (Vite would inline them).
//
// Vendor prefixes follow browserslist, as autoprefixer did under Mix: the
// "browserslist" key in package.json or a .browserslistrc, else "defaults".
const editorCss = () => {
    let css = '';
    const targets = browserslistToTargets(browserslist(undefined, { path: root }));

    return {
        name: 'laravel-grapesjs-css',
        apply: 'build',
        buildStart() {
            const result = sass.compile(join(root, 'src/resources/scss/gjs.scss'), {
                importers: [packageImporter],
                quietDeps: true,
                silenceDeprecations: ['import', 'global-builtin'],
            });

            for (const url of result.loadedUrls) {
                if (url.protocol === 'file:') this.addWatchFile(fileURLToPath(url));
            }

            css = result.css;
        },
        generateBundle(options) {
            const minify = this.environment.config.build.minify !== false;
            const { code } = transform({ filename: 'editor.css', code: Buffer.from(css), minify, targets });

            this.emitFile({ type: 'asset', fileName: 'assets/editor.css', source: code });
        },
    };
};

// grapesjs-blocks-bootstrap4 is a UMD build that only uses GrapesJS for
// require('grapesjs').plugins.add('grapesjs-blocks-bootstrap4', plugin).
// Since 0.23 that global registration logs a deprecation error, and the
// require would pull in the CommonJS build of GrapesJS next to the ES module
// (GrapesJS twice in the bundle). Give the package a grapesjs whose
// plugins.add() returns the plugin, so its default export is the plugin
// function that gjs.js passes to init({ plugins }).
const bootstrap4Shim = () => {
    const id = '\0laravel-grapesjs-bootstrap4-grapesjs';

    return {
        name: 'laravel-grapesjs-bootstrap4-shim',
        enforce: 'pre',
        resolveId(source, importer) {
            if (source === 'grapesjs' && importer && importer.includes('/node_modules/grapesjs-blocks-bootstrap4/')) return id;
            return null;
        },
        load(file) {
            if (file !== id) return null;
            return 'const grapesjs = { plugins: { add: (id, plugin) => plugin } };\nexport const plugins = grapesjs.plugins;\nexport default grapesjs;\n';
        },
    };
};

// Put the /*! license comments of the bundled packages in editor.js.LICENSE.txt,
// with a pointer to that file at the top of editor.js (as webpack did).
const extractLicenses = () => {
    const comments = new Map();

    return {
        name: 'laravel-grapesjs-licenses',
        apply: 'build',
        buildStart() {
            comments.clear();
        },
        transform(code, id) {
            const found = [...code.matchAll(/\/\*![\s\S]*?\*\//g)].map(([comment]) => comment);
            if (found.length) comments.set(id, found);
        },
        generateBundle(_, bundle) {
            const chunk = bundle['assets/editor.js'];
            if (!chunk || chunk.type !== 'chunk' || comments.size === 0) return;

            chunk.code = '/*! For license information please see editor.js.LICENSE.txt */\n' + chunk.code;
            this.emitFile({
                type: 'asset',
                fileName: 'assets/editor.js.LICENSE.txt',
                // In the order of the modules in the bundle, so every build gives the same file.
                source: [...new Set(chunk.moduleIds.flatMap((id) => comments.get(id) || []))].join('\n\n') + '\n',
            });
        },
    };
};

export default defineConfig(({ mode }) => ({
    base: './',
    publicDir: false,
    plugins: [bootstrap4Shim(), editorCss(), copyStatic(), extractLicenses()],
    build: {
        outDir: 'dist',
        emptyOutDir: true,
        sourcemap: mode === 'development',
        minify: mode !== 'development',
        lib: {
            entry: resolve(root, 'src/resources/js/index.js'),
            formats: ['iife'],
            name: 'LaravelGrapesjs',
            fileName: () => 'assets/editor.js',
        },
    },
}));
