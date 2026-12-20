import grapesjs from 'grapesjs';
import BasicBlocks from 'grapesjs-blocks-basic';
import Bootstrap4Blocks from 'grapesjs-blocks-bootstrap4';
import CodeEditor from "./plugins/code-editor"
import ExtraButtons from "./plugins/extra-buttons"
import ImageEditor from "./plugins/image-editor"
import CustomFontFamily from "./plugins/custom-font-family"
import Loader from "./plugins/loader"
import Notifications from "./plugins/notifications"
import SaveButton from "./plugins/save-button"
import BackButton from "./plugins/back-button"
import Templates from "./plugins/templates"
import CustomTypes from "./plugins/custom-types"
import DeviceButtons from './plugins/device-buttons'
import BackgroundImage from "./plugins/background-image"
import PluginsLoader from "./plugins/plugins-loader"
import StyleEditor from "./plugins/style-editor"
import LinkableImage from "./plugins/linkable-image"

let config = window.editorConfig;
delete window.editorConfig;

let plugins = []
let pluginsOpts = {}

if(config.pluginManager.basicBlocks){
	// Since 1.0 the plugin is an exported function, it no longer registers
	// itself as 'gjs-blocks-basic' on the global plugin manager.
	plugins.push(BasicBlocks)
	pluginsOpts[BasicBlocks] = config.pluginManager.basicBlocks;
}

if(config.pluginManager.bootstrap4Blocks){
	plugins.push(Bootstrap4Blocks)
	pluginsOpts[Bootstrap4Blocks] = config.pluginManager.bootstrap4Blocks;
}

if(config.pluginManager.codeEditor){	
	plugins.push(CodeEditor)
	pluginsOpts[CodeEditor] = config.pluginManager.codeEditor
}

if(config.pluginManager.imageEditor){	
	plugins.push(ImageEditor)
	pluginsOpts[ImageEditor] = config.pluginManager.imageEditor
}

if(config.pluginManager.templates){	
	plugins.push(Templates)
	pluginsOpts[Templates] = config.pluginManager.templates
}

plugins = [
	...plugins,
	CustomFontFamily,
	BackgroundImage,
	Loader,
	Notifications,
	CustomTypes,
	ExtraButtons,
	SaveButton,
	BackButton,
	DeviceButtons,
	PluginsLoader,
	StyleEditor,
	LinkableImage,
]

pluginsOpts = {
	...pluginsOpts,
	[BackgroundImage]: {},
	[CustomFontFamily]: {fonts: config.pluginManager.customFonts},
	[Loader]: {},
	[Notifications]: {},
	[CustomTypes]: {},
	[ExtraButtons]: {},
	[SaveButton]: {},
	[BackButton]: {},
	[DeviceButtons]: {},
	// GrapesJS 0.23 spreads plugin options into an object, so pass the list
	// under a key instead of as the options themselves.
	[PluginsLoader]: { plugins: config.pluginManager.pluginsLoader },
	[StyleEditor]: {},
	[LinkableImage]: {},
};

config.plugins = plugins

// GrapesJS 0.19 writes <!DOCTYPE html> in the canvas frame (standards mode).
// 0.18 left it out, so the canvas rendered in quirks mode, where an element
// with height: 100% (like the iframe component) fills the page. Keep that.
config.canvas = { frameContent: '', ...(config.canvas || {}) }
config.pluginsOpts = pluginsOpts

// Since GrapesJS 0.19 the remote storage takes its settings from
// storageManager.options.remote and stores the project data (pages, styles,
// assets). The PHP side still sends urlStore and headers at the top and
// EditorTrait::store_gjs_data() reads the fields <id>components, <id>styles,
// <id>css and <id>html. Map the one onto the other.
if (config.storageManager) {
	const { urlStore, headers, ...storageManager } = config.storageManager
	const prefix = storageManager.id || ''

	config.storageManager = {
		...storageManager,
		options: {
			...(storageManager.options || {}),
			remote: {
				urlStore,
				headers,
				onStore: (data, editor) => ({
					[`${prefix}components`]: JSON.stringify(editor.getComponents()),
					[`${prefix}styles`]: JSON.stringify(editor.getStyle()),
					[`${prefix}css`]: editor.getCss(),
					[`${prefix}html`]: editor.getHtml(),
				}),
				...((storageManager.options || {}).remote || {}),
			},
		},
	}
}

let editor = grapesjs.init(config);

if(config.exposeApi){
	Object.defineProperty(window, 'gjsEditor', {
		value: editor
	})
}
