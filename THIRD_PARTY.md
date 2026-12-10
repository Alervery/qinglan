# Third-party sources and boundaries

Qinglan's own application code is MIT. Existing third-party copyright notices are retained.

- qfdk/qimen, commit 1d0d1c5b39755e67525a11e68bab9b73baae1937: MIT, original notice in licenses/qfdk-qimen-MIT.txt. Adapted scoring/constants under src/scoring/vendor/qfdk retain provenance in sources.json.
- oceanjustinlin/qimen, commit 366899f7f27d5d2ef697aa4c8fb25abf28a138c9: MIT, licenses/ocean-qimen-MIT.txt; adapted ES modules under src/scoring/vendor/ocean.
- atopx/qimen, commit 8eb06d007d4a5fcc5352d9054f81469e5f023f45: MIT, licenses/atopx-qimen-MIT.txt. Pattern references identify the implementation and are not a claim that the upstream wrote this whole application.
- lunar-javascript, React/react-dom: their original MIT notices are in licenses/. Lucide uses its own included license. Vite/build dependencies retain their package licenses.
- Electron uses MIT plus Chromium and bundled third-party notices. The portable Windows distribution retains Electron's LICENSE and LICENSES.chromium.html. It does not turn Chromium components into exclusively original project code.

The default Android release does NOT bundle Baidu or AMap SDKs, keys or location permissions. Own optional adapter code is under android/app/src/maps/. Enabling those SDKs requires the developer's own applicable agreements and service rights; their SDK, data, service and trademark rights are not granted by MIT. See docs/MAPS.md.

No modern complete books, page scans, OCR corpus, private notes, source PDFs or mixed-license national geodata are redistributed. The public corpus contains factual entity identities, newly written project guidance and licensed code references. Long-form private-book material was excluded; exact matching against 5,085 modern-book text windows found overlap only in the separately MIT-attributed qfdk constant source. That comparison is a release check, not an assertion of copyright ownership over traditional facts or texts.

The mountain/compass icon was provided/generated for this project; other public backgrounds are newly authored geometric SVGs. The earlier character/reference artwork is not bundled. Product names identify dependencies and do not imply endorsement.
