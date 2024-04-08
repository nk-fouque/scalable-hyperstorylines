# Changelog

<a name="0.3.3"></a>
## 0.3.3 (2024-04-08)

### Changed

- 🎨 Blank lines [ed03d5f]
- ♻️ Moved sidebar to proper JS [50e27f7]
- ♻️ Separate class for coordinated view [fa42f34]
- ♻️ Made coordinated view generic to geometry [2e900cb]

### Removed

- 🔥 Deleted remaining GSL code [c8e1852]
- 🔥 Deleted remaining GSL code [6a89e5d]


<a name="0.3.2"></a>
## 0.3.2 (2024-04-05)

### Changed

- ♻️ Cleaning variables [d509468]

### Fixed

- 🐛 Detecting closest scene properly independently of the window size [f19f47b]
- 🐛 Detecting links inside open scenes [93179f3]
- 🐛 Detecting links inside open scenes [f07faaf]
- 🐛 Coordinated view centers automatically [e93be09]


<a name="0.3.1"></a>
## 0.3.1 (2024-04-04)

### Added

- ✨ Coordinated View switch from regular view [bad6c10]
- ✨ Prevent lines entangling when expanding scene [a9545c3]

### Removed

- 🔇  [ad4c202]

### Fixed

- 🐛 Fixed glyph taking term color when selected [aa7dab4]


<a name="0.3.0"></a>
## 0.3.0 (2024-04-03)

### Added

- ✨ Initial import of GSL Coordinated view on separate url [f257a14]

### Changed

- ♻️ Changed Coordinated view to use main code where trivial [a360dcc]
- ♻️ Changed Coordinated view to use main code where trivial [1276199]


<a name="0.2.6"></a>
## 0.2.6 (2024-04-02)

### Added

- ✨ Add article for cluster glyph [1b7a0f4]
- ✨ Move by dragging the graph [fd8fc76]
- ✨ PAOHvis-like outliers [492d575]

### Changed

- ⚡ Less scrolling [e56d0ef]
- 💄 Aligned scrollbar [ff002a4]
- 🎨 Cleaned d3 event handling [e6d05f5]
- 💄 Moved back to using saturation for selection [f66421a]
- 🎨 Moved hotfix to y-axis class [6c6bac5]
- ⚡ Reduce amount of updateScroll [32d4f87]
- ⚡ Save up on costly update after expanding scene [5a319bb]

### Fixed

- 🐛 Fixed strange interactions between colors and filtering [7948f48]


<a name="0.2.5"></a>
## 0.2.5 (2024-03-28)

### Changed

- ⬆️ Upgrade Bootstrap to 5.3.3 [72de040]
- ⚡ Slight Optimization [62e9a48]
- ⬆️ Upgraded d3 to v7 and updated event handling [db2835a]

### Fixed

- 🐛 Fixed nested lines [79f40a4]


<a name="0.2.4"></a>
## 0.2.4 (2024-03-28)

### Changed

- ♻️ Included context menu in entity interactions [edf7d2a]
- 💄 Aligned glyph colors with other styles [a69b2ed]

### Fixed

- 🐛 Allowed context menu and colors on entities inside glyphs [a3975bc]
- 🐛 Allowed retaining scene glyphs after filtering [322fd6d]
- 🐛 Do not trigger scene expansion for cluster-glyph [7aed54f]
- 🐛 Finished removing hard references to locations [58e79d5]


<a name="0.2.3"></a>
## 0.2.3 (2024-03-27)

### Added

- ✨ Transition between standard storylines and map glyphs via a button [20373bb]

### Changed

- ♻️ Fully removed gsl so everything works with hsl [1c1ad95]
- ♻️ Changed map support to generic geometries support [eb8ea59]


<a name="0.2.2"></a>
## 0.2.2 (2024-03-27)

### Changed

- 🚨 Linting JS and replaced &#x3D;&#x3D; with &#x3D;&#x3D;&#x3D; [f63a74c]
- ♻️ Made HSL and Map Glyphs run on the same code with appropriate switches [f613635]
- ♻️ Made HSL and Map Glyphs run on the same narrative.js [58cabe6]


<a name="0.2.1"></a>
## 0.2.1 (2024-03-26)

### Added

- ✨ Allow several maps in the dataset [9503e90]

### Changed

- ♻️ Aligned GSL and HSL html and main js [b3ec26b]
- ♻️ Made GSL work on the same code as HSL [7086e7c]


<a name="0.2.0"></a>
## 0.2.0 (2024-03-25)

### Added

- ✨ Added First GSL visualisation [3f1f38f]


<a name="0.1.5"></a>
## 0.1.5 (2024-03-22)

### Added

- ✨ Legend for aggregation with color [2f8554c]

### Changed

- ♻️ Moved color legend code [6a27519]
- ♻️ Cleaned function names [0b03aa5]
- ♻️ Clean inria-hal generation code [621d3a8]
- 💄 Changed the method to highlight color to HCL domain [d875894]

### Removed

- 🔥 Removed &quot;link-ghost&quot; [948f82e]

### Miscellaneous

-  :monocle_face: New aggregation fields for inria-hal dataset [07436d9]


<a name="0.1.4"></a>
## 0.1.4 (2024-03-21)

### Added

- ✨ Changes to selection impacts on style [d6204e3]
- ✨ Aggregation on y axis adds colors to storylines [0c40a8f]

### Changed

- 💄 Fixed menu positions [2793a00]
- 🚨 Lint HTML [f382c4f]
- 💄 Align buttons correctly [1d8b6c5]

### Fixed

- 🐛 Fix old import line [16fd55c]
- 🐛 Fix inria dataset [63306bc]
- 🐛 Fix dataset generation [091f78b]


<a name="0.1.3"></a>
## 0.1.3 (2024-03-18)

### Added

- ✨ New aggregator for inria teams [394c555]
- ✨ add locations to inria-hal [dd66c86]
- ✨ Hypergraph generation from dataset inria-hal [8290e5b]
- ✨ New dataset generation inria-hal [4316926]

### Changed

- ♻️ Made aggregator code a bit more generic and handle errors [e1d1fd0]
- 🚨 Lint Python [74a00f7]

### Fixed

- 🐛 Minor fix in sidebar [845d8c2]

### Security

- 🔒 Removed inline ELASTIC_PASSWORD [9f608c7]


<a name="0.1.2"></a>
## 0.1.2 (2024-03-13)

### Added

- ✨ Add context menu to select and filter entities [bb7eea5]

### Fixed

- 🐛 Added feature to manually color Entities [2f707ad]
- 🐛 Fixed search keyword box not disappearing [2af880f]


<a name="0.1.1"></a>
## 0.1.1 (2024-03-13)

### Added

- 🎉 Starting new project [b64eea5]

### Changed

- 🚨 Lint HTML [9ec20d3]
- 🚨 Lint Python [7f15910]
- 🚨 Lint CSS [c18f865]
- 🚨 Lint all JS [0c1b714]
- ⬆️ Update Elasticsearch parameters for newer version [ab23663]
- ⬆️ Bump python version [601c92b]


<a name="0.1.0"></a>
## 0.1.0 (2024-03-13)

### Miscellaneous

-  Initial commit [1423a23]


