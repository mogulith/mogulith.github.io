# Mogulith

The Mogulith site: https://mogulith.com (hosted on Cloudflare). GitHub Pages serves the same files at https://mogulith.github.io.

Plain HTML, CSS and JavaScript, with no build step. To see it on your own computer, run `python3 -m http.server` in this folder and open http://localhost:8000.

- `index.html` holds almost every word on the page.
- `js/config.js` says where enquiries go. Put the address of a real recording in `sampleVideo` and it replaces the animated sample on the first screen.
- `js/sample.js` is the animated sample. `js/stage.js` is the Fi Money setup. `js/form.js` is the form. `js/replay.js` plays the visitor's own visit back at the end and can draw it as a picture. Nothing from it is saved or sent.
- `example/` is a sample of the one page a founder gets, made from a single visit to Datawrapper.
- `css/site.css` holds the main colour (`--hot`). The logo is the `#mark` symbol in `index.html`.
- The `?v=16` after file names makes browsers fetch the new files. When you change a CSS or JavaScript file, raise that number everywhere it appears.

Archivo is included under the SIL Open Font License. The screenshots in `img/sample` are of Datawrapper's public site, used as an example. Datawrapper isn't a client.

## Putting a change live

A push to `main` updates mogulith.github.io in a minute or two. It does not update mogulith.com: that needs a new deployment of the `mogulith` Worker in Cloudflare with these files, or the repository connected to that Worker so that each push publishes by itself.
