# TeX engine for the CV builder

pdfTeX compiled to WebAssembly, and the TeX files it needs, served to the
admin's CV builder. See `admin/docs/cv_architecture.md` §8.

## The engine

`engine.js` and `swiftlatexpdftex.wasm` are `swiftlatexpdftex.js` and
`swiftlatexpdftex.wasm` from the SwiftLaTeX release v20022022, **unmodified**.

- Copyright (c) SwiftLab, 2018-2022
- Licence: GNU Affero General Public License v3, in `LICENSE.txt` beside this file
- Source: https://github.com/SwiftLaTeX/SwiftLaTeX/tree/v20022022
- Release: `20-02-2022.zip`, sha256
  `cf5535ffe9cdf42f7c4522e96bba4d33db10c418a7ceb24e5d80504be7de7150`

The MIT licence of the rest of this repository does not cover this folder.
Do not edit the engine: the AGPL asks more of whoever serves a modified copy.

## The TeX files

`tex/` holds files from TeX Live 2024, each under its own licence, which its
header or its package on https://ctan.org gives: the LaTeX Project Public
License for most packages, the SIL Open Font License for the AMS Computer
Modern fonts, and the GPL with a font exception for cm-super (`sf*.pfb`).
Copies are unmodified except for two generated files:

- `tex/pdftex/10/swiftlatexpdftex.fmt.gz`: the LaTeX format, built by this
  engine from TeX Live's sources, with English hyphenation only
- `tex/pdftex/11/pdftex.map`: the lines of TeX Live's font map for the fonts
  included here

## Changing it

`npm run cv:engine` in `admin/` rebuilds the folder and `MANIFEST.sha256`,
which a test checks. The files are served as immutable, so give the folder a
new version, in `src/cv/compile/enginePath.ts`, whenever any of them changes.
