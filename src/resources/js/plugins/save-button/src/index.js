export default (editor, opts = {}) => {
  editor.Panels.addButton('options', {
    id: 'save',
    className: 'fa fa-save',
    command(editor) {
      // editor.store() returns a promise, it no longer takes a callback.
      editor.store()
        .then(() => editor.runCommand('notify', {
          type: 'success',
          title: 'Success',
          message: "Page Saved Successfully"
        }))
        .catch(() => editor.runCommand('notify', {
          type: 'error',
          title: 'Error',
          message: "The page could not be saved"
        }));
    },
    attributes: {
      title: 'Save'
    }
  });
};