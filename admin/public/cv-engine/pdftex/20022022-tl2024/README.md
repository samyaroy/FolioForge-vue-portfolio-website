# TeX engine for the CV builder

pdfTeX compiled to WebAssembly, and the TeX files it needs, served to the
admin's CV builder. See `admin/docs/cv_architecture.md` §8.

## The engine

`engine.js` and `swiftlatexpdftex.wasm` are `swiftlatexpdftex.js` and
`swiftlatexpdftex.wasm` from the SwiftLaTeX release v20022022, **unmodified**.

- Copyright (c) SwiftLab, 2018-2022
- Licence: GNU Affero General Public License v3, in `LICENSE.txt` beside this file
- Source: https://github.com/SwiftLaTeX/SwiftLaTeX/tree/v20022022, with an
  unchanged copy at https://github.com/samyaroy/SwiftLaTeX/tree/v20022022
- Release: `20-02-2022.zip`, sha256
  `cf5535ffe9cdf42f7c4522e96bba4d33db10c418a7ceb24e5d80504be7de7150`

The MIT licence of the rest of this repository does not cover this folder.
Do not edit the engine: the AGPL asks more of whoever serves a modified copy.

## The TeX files

`tex/` holds files from TeX Live 2024, each under its own licence. The full
texts are in `licenses/`, and each package's source is at
`https://ctan.org/pkg/<package>`.

| Licence | Packages | Text |
| --- | --- | --- |
| LaTeX Project Public License | latex, latex-fonts (`lasy*`), tools, graphics, graphics-def, l3backend, babel, babel-english, hyperref, url, etoolbox, fancyhdr, setspace, preprint (`fullpage.sty`), iftex, atbegshi, atveryend, auxhook, bigintcalc, bitset, gettitlestring, hycolor, infwarerr, intcalc, kvdefinekeys, kvoptions, kvsetkeys, ltxcmds, pdfescape, pdftexcmds, refcount, rerunfilecheck, uniquecounter | `LPPL-1.3c.txt` |
| SIL Open Font License 1.1 | amsfonts (`cm*.pfb`) | `OFL-amsfonts.txt` |
| SIL Open Font License 1.1 | marvosym (`marvosym.sty`) | `OFL-marvosym.txt` |
| GNU GPL, version 2 or later, with a font exception | cm-super (`sf*.pfb`, `cm-super-ts1.enc`) | `GPL-2.0.txt`; the exception is in `cm-super-README.txt` |
| GNU GPL | pdftex (`glyphtounicode`), ConTeXt (`supp-pdf.mkii`) | `GPL-2.0.txt` |
| MIT | enumitem, titlesec | at the end of each file |
| ec fonts notice | ec (`tc*`) | `ec-copyrite.txt` |
| Knuth's terms: copy freely, rename if changed | cm (`cm*` metrics) | https://ctan.org/license/knuth |
| Public domain (CC0) | graphics-cfg (`color.cfg`) | at the top of the file |

The ec notice asks that its files be passed on together. Only the font metrics
TeX Live generates from them are here; the complete set is at
https://ctan.org/pkg/ec.

Copies are unmodified except for two generated files:

- `tex/pdftex/10/swiftlatexpdftex.fmt.gz`: the LaTeX format, built by this
  engine from TeX Live's sources, with English hyphenation only
- `tex/pdftex/11/pdftex.map`: the lines of TeX Live's font map for the fonts
  included here

## Changing it

`npm run cv:engine` in `admin/` rebuilds the folder and `MANIFEST.sha256`,
which a test checks. The files are served as immutable, so give the folder a
new version, in `src/cv/compile/enginePath.ts`, whenever any of them changes.
