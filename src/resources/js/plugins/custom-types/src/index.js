export default (editor, opts = {}) => {
  editor.BlockManager.add("iframe", {
    category: 'Basic',
    label: "iframe",
    type: "iframe",
    content: "<iframe> </iframe>",
    selectable: true,
    attributes: { class: 'fa fa-file' },
  });

  // In GrapesJS 0.19 the built-in iframe view is broken: it extends
  // `ComponentView.extend` instead of `ComponentView`, so it has no `extend`
  // and no `render`. Give the type the same view, built on the default one.
  const iframeType = editor.DomComponents.getType("iframe");
  const iframeViewBroken = iframeType && typeof iframeType.view.extend !== "function";
  const defaultView = editor.DomComponents.getType("default").view;
  const iframeView = iframeViewBroken ? {
    view: defaultView.extend({
      tagName() {
        return "div";
      },

      initialize(...args) {
        defaultView.prototype.initialize.apply(this, args);
        this.listenTo(this.model, "change:attributes:src", this.updateSrc);
      },

      updateSrc() {
        const frame = this.el.querySelector("iframe");
        frame && frame.setAttribute("src", this.getFrameSrc());
      },

      render(...args) {
        defaultView.prototype.render.apply(this, args);
        const frame = document.createElement("iframe");
        frame.setAttribute("class", `${this.ppfx}no-pointer`);
        frame.setAttribute("style", "width: 100%; height: 100%; border: none");
        frame.setAttribute("src", this.getFrameSrc());
        this.el.appendChild(frame);
        return this;
      },

      getFrameSrc() {
        return this.model.getAttributes().src || "";
      },
    }),
  } : {};

  editor.DomComponents.addType("iframe", {
    ...iframeView,
    isComponent: el => el.tagName === "IFRAME",
    model: {
      defaults: {
        type: "iframe",
        traits: [
          {
            type: "text",
            label: "src",
            name: "src"
          }
        ]
      }
    }
  });

  editor.DomComponents.addType('image', {
    isComponent: el => el.tagName == 'IMG',
    model: {
      defaults: {
        traits: [
          {
            name: 'src',
            placeholder: 'Insert image url here.',
          },
          {
            type: 'button',
            text: 'Choose Image',
            full: true, // Full width button
            command: function (editor) {
              editor.getSelected().trigger('active')
            },

          },
          'alt',
        ],
      },
    },
  });
};