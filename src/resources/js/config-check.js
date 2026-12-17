let config = window.editorConfig;

if (!config || Object.keys(config).length === 0) {
	throw new Error('No config found');
}
