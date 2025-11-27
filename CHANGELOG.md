# Changelog

<a name="0.12.0"></a>

## 0.12.0 (2025-11-27)

### Added

- 👷‍♂️ Add basic Dockerfile [632240f]
- ✨ Allow some dimensions to be removed manually [3ebcfa8]

### Changed

- 🍱 Detect structure locations [c250596]
- ♻️ Reimplemented timeline split with new selectors [49f164f]

### Removed

- 🔇 Removed geometry logs [9f58f73]
- 🔥 Removed GSL selectors from options panel [4016c43]

### Fixed

- 🐛 Fixed optional dim in tracked entities [ad27c9e]

<a name="0.11.3"></a>

## 0.11.3 (2025-10-20)

### Added

- ✨ Allow empty dimensions and enable for coordinated view [d3be65b]

### Changed

- ♻️ Prepare space for new extra selectors [8af9300]
- 🍱 Manually cleaned Europe GeoJSON [75d3d73]
- 🍱 Added standardized property &#x27;name&#x27; in geojson [8691864]
- 🚸 Indication for dimensions still loading [89ec3eb]

### Removed

- 🔇 Remove logs and commented blocks [ee3020f]

### Fixed

- 🐛 Fixed default filter name when missing map data [27a965d]
- 🐛 Restored interactions on coordinated view [7bb5040]

### Miscellaneous

- 🚧 Fixed coordinated view with new implementation [36441b4]
- 🚧 Reimplemented GSL Map Glyphs with local datasets but broke coordinated view [32e3ff0]

<a name="0.11.1"></a>

## 0.11.1 (2025-10-15)

### Changed

- 🍱 Script to convert MobyGames JSON into RDF [d801c91]
- 🍱 Separated moby data downloader from analyzer [8befac3]

### Miscellaneous

- 🔐 Ignore .env in moby [1d9aa7b]
- 🚧 Skeleton for parsing Mobygames API [c222a54]

<a name="0.11.0"></a>

## 0.11.0 (2025-10-15)

### Changed

- 🍱 Update static files for geography datasets [47bcb04]
- 🍱 Inputs for geojson generation [f32996e]
- 🍱 New dataset generation for geojson with geonames [809e64b]
- 🍱 Improve Conference geonames retrieval for less errors [c83c74e]

### Miscellaneous

- 🚧 Reimplemented GSL coordinated view with local geography datasets [9ecad2f]

<a name="0.10.2"></a>

## 0.10.2 (2025-10-13)

### Added

- ✨ Properly retrieves property and classes label if any [95797c4]

### Changed

- 🍱 Demo minimal dataset [27ea397]
- 💄 Added ego to tracked entities [00db46a]
- 💄 Force minimum size for aggregations to differentiate from non aggregated hybrid [453bfd8]

### Fixed

- 🐛 Fix iterator for outliers relationships [95d6406]
- 🐛 Entity placement relative to previous scene is now better computed [8fc24d2]
- 🐛 Aggregated entity will not appear as outlier if it is used by hybrid [7339ac7]

### Miscellaneous

- 📝 Document compatibility issues [fb413c2]

<a name="0.10.1"></a>

## 0.10.1 (2025-09-12)

### Added

- ✨ Prevent accidentally leaving page [bdd2ece]
- ✨ Explicit No Information in color legend [6dc1d46]

### Changed

- 🍱 Added switch in dataset generation to anonymize dataset [d100681]
- ⬆️ Moved dependencies for dataset generation to dev-packages [0c5a47d]
- 🚸 Reimplemented loading lock for expanding scene [ed24d9b]
- 🚸 Explicit loading for search [5668a40]
- ♻️ Avoid duplicate line for search modal height control [11d2e74]

### Fixed

- 🐛 Fixed SKOS transition failure not filtering out branch [e294926]
- 🐛 Preventing recursive aggregation in front [2416671]
- 🐛 Fixed could not track an entity from a complex relationship filter if the filter came from a converted entity
  filter [81bffbb]
- 🐛 Fixed tracked entities stats not updated [42f3b63]
- 🐛 Fixed filtered entity stats not well updated when created from tracked box [7bebc82]
- 🐛 Fixed aggregate by menu sometimes contains incorrect options [4043ad0]
- 🐛 Fixed filter by menu sometimes empty [ae8abd7]
- 🐛 Fixed duplicate x binding breaking queries [d4f0e71]
- 🐛 Fixed manual group kept as filtered when ungrouped [2245094]
- 🐛 Fixed date pickers sometimes not empty when starting page [5349c0d]
- 🐛 Fixed open scenes with hybrid [05102fc]
- 🐛 Fixed modifying outlier value in nested scene [48574a8]
- 🐛 Fixed forcing pos of aggregated characters in nested narrative [4badcc9]

### Miscellaneous

- 🥅 Detect Virtuoso Anytime Query Timeout and handle as HTTP 504 error [ba6eb15]
- 🥅 Handle empty search results [a8bd9bc]
- 📝 Add recommendation for Virtuoso Index Scheme in README [8b7a12f]

<a name="0.10.0"></a>

## 0.10.0 (2025-06-23)

### Changed

- ⚡ Add filter for IRI where possible [1bd04d0]
- 🎨 Format queries [c80127a]

### Breaking changes

- 💥 Returned proper implementation with two graphs [d22a0a8]

### Fixed

- 🐛 Fixed issue preventing querying two graphs at the same time [dec6ca3]
- 🐛 Fixed date exclusive for timed properties [8d3623d]

<a name="0.9.7"></a>

## 0.9.7 (2025-06-18)

### Added

- ✨ Dev option to increase the display limit [f7a604c]
- ✨ Resetting selection when changing the level of aggregation [5623286]
- ✨ Exception to not treat labels as entities [c9cc43b]
- ✨ Reset button for dates filter [7214da2]

### Changed

- ⚡ Using more optimized predicate for string search [ea53ea7]
- 🍱 Clean some labels [f7c6604]
- ⚡ Reset before changing session [4b81eaf]
- ⚡ Cut moveToEntity if not in view [ed8b8dd]
- 💄 Changed Save Changes to Apply to avoid misunderstandings [deaf766]
- ♻️ Generic mechanism for queries needing a sliding window with LIMIT/OFFSET [4864268]
- 🚸 Focus search tab instead of closing it on ctrl+f somewhere else [260795d]
- 💄 Giving priority to color attribute over the orange term color [4a8f742]
- 🍱 Progress bar for Hal queries [cf76a2f]
- 🍱 DBLP Url for conferences [65c0c28]
- 🍱 New reference for journals [aa124ed]
- 🍱 Order corrections for geonames [ff4df3c]
- 🍱 New corrections for geonames [84e9e79]
- 🍱 Adding file type to detect author processing charges [139b1e0]
- 🍱 Saving the errors of revconf only after 2018 [2bf4292]
- 🍱 Adapted geo script to revconf format locations [3768002]
- 🍱 Linking missing conferences where possible [b3d5065]
- 🍱 Getting more accurate data from RADAR [c3a72ce]
- 🍱 Clearer variable name for name dictionaries [eb84b33]
- 🍱 Adding Stamp acronym as alternate label [95f3f94]
- 🍱 Exploiting the Revconf referential for data about conferences, journals and publishers [b6d660f]
- 💄 Displaying URI in details [f972f99]

### Fixed

- 🐛 Fixed bif:contains not correctly used [ed1c463]
- 🐛 Fixed URI treated like entity [6bda08a]
- 🐛 Fixed ids of literals in search results [a9f74fe]
- 🐛 Fixed date filters exclusive [86a3282]
- 🐛 Made transitive patterns less likely to trigger anytime query [c3a56eb]
- 🐛 Clean literals for barchart [e61691f]
- 🐛 Fixed display limit warning wrongly blaming relationship limits [b4c1ade]
- 🐛 Fix contextmenu receiving undefined values [fe0c4c8]
- 🐛 Fixed missing data in filter by with rolling queries [2c3f289]
- 🐛 Fixed unable to create session inference graph from big graphs [a5a28a0]
- 🐛 Fixed hybrid entities not attached to manual groups [ca1126b]
- 🐛 Prevent manual groups from having thicker lines than the limit [c996b04]
- 🐛 Clear edit-selection when changing the view to avoid keeping unseen entities selected [aed6bfc]
- 🐛 Fix dimension for manual group of SKOS concepts [4ab40e3]
- 🐛 Fix manual groups in filters incorrectly computed [585db1b]

<a name="0.9.6"></a>

## 0.9.6 (2025-04-01)

### Added

- ✨ Allow search to find manual groups [b1980f9]
- ✨ Allow grouping for track just like filter [f3aff10]
- ✨ Display dimension name in search instead of URI [193752e]
- ✨ Allow creating a new manual group before filtering [2770b15]

### Changed

- 💄 Removed gray from possible colors in palette [869bfb9]

### Fixed

- 🐛 Fixed filters on axis not resetted properly [f617fca]
- 🐛 Fixed manual group stats in filter box [53baedd]
- 🐛 Fixed manual group stats in filter box [7b0fd13]
- 🐛 Fixed manual group not fully removed from filter and tracker [3c4759d]
- 🐛 Fixed tracked manual group unoptimized transitivity [a12ed83]
- 🐛 Fixed filter manual group unoptimized transitivity [5c468b9]
- 🐛 Fix searched SKOS Concepts not associated with the right dimension [e24ade5]

<a name="0.9.5"></a>

## 0.9.5 (2025-03-21)

### Added

- ✨ Allow interaction with entity from the filter [7725666]
- ✨ Hybrid entities coming in and out of groups [8fafeba]
- ✨ Make groups of more than one minimum thickness more distinguishable [771a120]

### Changed

- 🚸 Setting rdfs:label as default for z if present [5f30d68]
- 🚸 Explicit relationship type name in search modal title [f09113a]
- 🎨 Format imports [c8144d7]

### Fixed

- 🐛 Fixed entities from filters missing some fields [8366e1b]
- 🐛 Fixed incorrect checking of filters to disable [98f198a]
- 🐛 Fixed open several scenes with hybrid [2143e4a]
- 🐛 Fixed open scenes with hybrid [e27ad6d]
- 🐛 Fixed manual groups of manual groups not working [ddc8274]

### Miscellaneous

- 🧑‍💻 Option to disable hybrid entities [5359eec]
- 🚧 WIP Hybrid entities coming in and out of groups [aca7323]
- 🚧 Allow color aggregation to use manual groups [fbd0fd6]

<a name="0.9.4"></a>

## 0.9.4 (2025-03-13)

### Added

- ✨ Bulk filter on axis too [42d5cbf]
- ✨ Search and filter by bulk [e48e139]
- ✨ Button to manually transition from axis filter to relationship filter [0f4471f]
- ✨ Toggle between union and intersection of filters [4250ec3]
- ✨ Date information when filtering on axis [e8cadfd]

### Changed

- ♻️ Renamed variables in get_source [50bc339]
- ♻️ Renamed getters more explicitly [360e3f2]
- ♻️ Made dropdown code reusable for options [f57a8de]
- 💄 Changed Dev options to Advanced Options [627479f]

### Removed

- 🔇 Mute leftover log [b7e0e65]

### Fixed

- 🐛 Fixed refresh button in wrong modal [95c4a1e]
- 🐛 Fixed truncature warning persisting when drawing no data [6c8bb59]
- 🐛 Fixed entity details accordion linked to their name instead of id [252bd8c]
- 🐛 Fixed transformation of complex axis filter to relationship filter [20b774b]
- 🐛 Fixed reset command not setting inference set [fea31c5]
- 🐛 Fixed dates in filter by timed property not correctly filtered [62be7fc]
- 🐛 Fixed Hidden entities still showing when used on z axis [1c3da14]
- 🐛 Fixed tracked entity not showing the right related entities [1153203]

### Miscellaneous

- 🩹 Fix attempt for links inside nested scene improperly linked to outliers [89bf164]
- 🧑‍💻 Added commands to create and reset a user session manually [207509e]

<a name="0.9.3"></a>

## 0.9.3 (2025-03-06)

### Added

- ✨ Allow turning complex data filters into complex axis filters [4622b81]
- ✨ Indicator when data is incomplete [d8fbfe6]

### Changed

- 💄 Improved untangling lines by referring to last position of the character instead of just its lats scene's
  position [b0df4dc]
- 💄 Cleaner timestamps in details [4d8e348]
- ♻️ Disambiguation of variables in aggregator queries [fa52579]
- 🚸 Clearer message on restricting filter to axis [d9851f9]

### Fixed

- 🐛 Fixed reset color not working [e2eeab2]
- 🐛 Fixed tracked entities box not disappearing when using "Stop tracking" [98d1c47]
- 🐛 Allow nodes to be flagged as aggregations later in the data builder [b24331e]
- 🐛 Display aggregation details even for literals [1918a31]
- 🐛 Fix count info breaking nested scenes [15b73ad]

<a name="0.9.2"></a>

## 0.9.2 (2025-03-03)

### Added

- ✨ Filters on the axis relax as relationship filters and can be created from them [7dc80fc]

### Changed

- ⚡ Fixed query size issues [3175abd]
- 💄 Only one button for Search modal [51089f0]
- 💄 Shelved rarely used selectors to options menu [295ae9c]
- 🚸 Clearly using relationship type&#x27;s name instead of &quot;relationship&quot; [8d279f8]
- 💄 Removed blue and orange in default palette and added new colors [e59936c]
- 💄 Clearer base type selector [d594df4]
- 💄 Avoid confusion of y and x selectors [1e80b85]
- 💄 Manual groups denoted in details [e7e8f5c]

### Fixed

- 🐛 Fixed clear all search not clearing tracker correctly [7aa54aa]
- 🐛 Fixed complex tracked entities [d0033af]

### Miscellaneous

- 🚧 Evaluating size of real results in backend [53dbeb3]

<a name="0.9.1"></a>

## 0.9.1 (2025-02-24)

### Added

- ✨ Read labels for classes and properties if they have some [a1019d4]
- ✨ Filter boxes for filters on axis [38051f0]

### Changed

- 🚨 Clean imports [64d19ac]
- 🚸 Lock session input to avoid duplicate submission [c74fdde]
- 💄 More explicit button for menu in details&#x27; properties [a10e755]
- 🍱 Get professional category as a timed property for INRIA people [2be39b0]
- 🍱 Generate data with class and property labels [96fd6b8]
- 💄 Search in entities results - Most used values on top [13ab785]
- 💄 Clearer name in property filter box [c3c8c43]

### Fixed

- 🐛 Fix details context menu [c5b768a]
- 🐛 Fixed filter on aggregation treated as optional [b5ad6b7]

### Miscellaneous

- 🩹 Fix link width in nested scenes (clipping issues still present) [3a10378]

<a name="0.9.0"></a>

## 0.9.0 (2025-02-21)

### Added

- ✨ Filter on the axis [52ffa29]

### Changed

- ⚡ Removed superfluous query when removing aggregation level [d07222a]
- 🎨 Tidy up dimension selector code [3a25a74]

### Fixed

- 🐛 Fixed error if search in page before init [cbc754a]

<a name="0.8.9"></a>

## 0.8.9 (2025-02-18)

### Added

- ✨ Interactions for entities in aggregation details [f6f09a5]
- ✨ Enable tracking terms [7c5ec05]
- ✨ Enable tracking manual groups [b79f0f2]
- 🔊 Restored loading on animated transition [1bd38d8]
- ✨ Enabled filtering by manual group [ba4e987]
- ✨ Tracked entities can&#x27;t be outliers [7dad4b7]
- ✨ Aligned style and interactions of details with the rest of the vis [79bab4c]
- ✨ Added aggregation from details panel [1220e39]
- ✨ Details show timed properties [598ff5e]
- ✨ Track from context menu [17b1fbb]
- ✨ Track groups [558763c]
- 🔊 Alert errors on most important queries [7fa01a7]
- ✨ Enabled right-click on z axis [490c30b]
- 🔊 Log faulty query [e3c475b]
- ✨ Manual groups in Z and tracked [fc321d6]
- ✨ Filtered entity highlighted in aggregation details [ff1037a]

### Changed

- 💄 Differentiate selected and non-selected term/tracked entity [c5d7527]
- ♻️ Differentiated filtered state [b311c94]
- ⚡ Improved performance of filters [850acb5]
- 💄 Slightly stabilized the zoom [1be6338]
- 💄 Made parts of the ui insensitive to zoom [cf85575]

### Removed

- 🔇 Muted some duplicate query logs [f1c9531]
- 🔥 Removed old terms for entities [0ad5ad2]

### Fixed

- 🐛 Tracked entity get out of aggregation [9796983]
- 🐛 Fixed date filter [9b90da5]
- 🐛 Fixed filters on statements [91b403a]
- 🐛 Fix properties on axis on top of details [52b7e0e]
- 🐛 Fixed filtering and tracking string literals [dbf8aa2]
- 🐛 Fixed tracker referring to filter [d431fab]
- 🐛 Fixed tracked entity also in Z [ce8902f]
- 🐛 Fixed duplicate appearances when tracked entity on Y axis [8d1911d]
- 🐛 Fixed aggr temporal in Z [ed0014f]

### Miscellaneous

- 🧑‍💻 Added button to force the interface to stop loading [d57496b]

<a name="0.8.8"></a>

## 0.8.8 (2025-02-12)

### Added

- ✨ Adding non-filtering entities as &quot;tracked entities&quot; [7553c13]
- ✨ Search in page backwards with shift+enter [89c937e]

### Changed

- ♻️ Fixed z optional name computed differently [986699e]
- 💄 Added buttons to control search in page [aef9000]
- 💄 Changed search in page from selection to simple partial highlight [e12c271]
- 💄 Show alternative label on top of details [7b06f21]
- ⚡ Changed filters to a specific implementation depending on aggregation type [5ab8180]
- 🍱 Fixed inria team keywords [4fa9acf]
- 🍱 Removed superfluous dates [713845d]
- 🍱 Reintroduced full text properties [d6e085e]
- ⚡ Reduced load of dataset generation script [8a8a506]
- ⚡ Removed useless label OPTIONAL clause [4e48e63]

### Removed

- 🔥 Removed unused axes file [4b403e6]

### Fixed

- 🐛 Fixed search results overflow [8563171]
- 🐛 Fix class aggregation [e2b8524]
- 🐛 Fixed legend-x disappearing [087491e]

### Miscellaneous

- 🥅 Catch Virtuoso error 42000 [19db701]

<a name="0.8.7"></a>

## 0.8.7 (2025-02-06)

### Added

- 🔊 Log session startup status [5daff5c]
- 🔊 Allow info alerts [301ece1]
- ✨ Search in page [c9da3f8]
- ✨ Move to created group just after creation [24a6776]
- ✨ Keep position after transition animation [c52d671]
- 🔊 Error 500 sends more information about the error [3276ba0]
- ✨ Alphabetical order available for barchart [acf7ef7]

### Changed

- ⚡ Improved skos query [6c03cde]
- ♻️ Avoid code duplication in animations [f534850]
- 💄 Change new manual group default name dynamically [46a8607]
- ⚡ Staggered the search request to avoid spamming the server [b227d94]
- 💄 Focus area on login modal open [7d2cad6]

### Fixed

- 🐛 Fixed query for missing labels [940af81]
- 🐛 Fixed details for missing labels [25001d1]
- 🐛 Fixed searched term [0989bd5]
- 🐛 Fixed aggregation to dates in dimension otehr than X [76a690e]
- 🐛 Fixed adding to an existing manual group [f214a56]
- 🐛 Fixed barchart query [7712fc8]
- 🐛 Fixed missing aggregation options in property dimension [78c0d5b]

### Miscellaneous

- 🩹 Barchart complete with pagination [61a17a6]

<a name="0.8.6"></a>

## 0.8.6 (2025-02-03)

### Added

- ✨ Appearances vertical order based on last scene [247ff34]
- ✨ Gradient applied on lines with big vertical displacement (wiggle) [9f3263f]

### Changed

- 💄 Removed fading for groups [4572148]
- 💄 Press enter to trigger login [af4a79c]
- 💄 Explicit colors in context menu [14e2cb1]
- 💄 Special cursor for manipulation selection [ab11d87]
- 💄 Grabbing cursor while dragging [cac51af]

### Fixed

- 🐛 Fixed checked slider disabled by default [095b6bb]
- 🐛 Fixed filtered not counted for aggregations [d482c96]
- 🐛 Moved request to list datasets to after login [426ffcd]

### Miscellaneous

- 🧑‍💻 Checkbox to disable fading lines [23a146a]
- 🥅 Show login error on screen [df33b38]
- 🥅 Catch Connection Refused Errors [2930e48]
- 🚧 Don&#x27;t fade filtered entities [6554966]

<a name="0.8.5"></a>

## 0.8.5 (2025-01-29)

### Changed

- ⚡ Only delay scroll when split storylines [67cc51c]
- ⚡ Fixed perf bottleneck in skos transitive option [f0899b4]
- 💄 Proxy selected color closer to normal selected [fe156c8]
- ⚡ Calculate viewport height in jQuery only once [9865464]
- ⚡ Simplify some calculations by using straight lines where appropriate [6d25297]
- ♻️ Refactored update delay as constant [4818709]
- 🎨 Moved hard coded variables to style files [d6f8f87]
- 💄 Divide dev options [1af7b16]
- ⚡ Solved performance of time dependent aggregations [beef9d0]
- 💬 Changed &quot;Delete Group&quot; to &quot;Ungroup&quot; [949a4bc]

### Fixed

- 🐛 Fixed quick animation not working as intended [fdd4d44]
- 🐛 Handling case of self aggregation [d9f5ce6]
- 🐛 Fixed aggregation in x and y at the same time [78a959c]
- 🐛 Compressed singleton group when outliers aren&#x27;t shown [2d4c425]
- 🐛 Fixed clip path for outliers in opened scene [c09c3dd]
- 🐛 Restored use of forced position in opened scene [271b42d]
- 🐛 Group height doesn&#x27;t count outliers [ae8fc3c]
- 🐛 Handle case of filter z dim group [9cdbb03]
- 🐛 Fixed number of relationships for filtered groups [f29d136]
- 🐛 Fixed filtered frame on groups [278a98c]
- 🐛 Fixed impossible to hide groups [e1bed99]
- 🐛 Fixed split storylines chart dimension [b4b3a40]
- 🐛 Fixed division by 0 in outliers [01ac193]
- 🐛 Fixed wrong inference set at session creation [aba6e15]
- 🐛 Fixed scene y aligned in the middle instead of top [17cce2c]
- 🐛 Removed all influence from outliers on the layout [3fea13c]

### Miscellaneous

- 📝 Document installation with pyenv [26acdb0]
- 🧑‍💻 Option to override default style [bc3dca9]
- 🧑‍💻 Options can be moved to side panel for quick access [1830f2e]
- 🧑‍💻 Option sliders show value [f78d3a7]
- 🧑‍💻 Dev option for line curvature [887e3d8]
- 🧑‍💻 Dev options for layout control [d6b1c65]
- 📝 Add default endpoint in README [fa9c67a]

<a name="0.8.4"></a>

## 0.8.4 (2025-01-21)

### Added

- ✨ Interaction to manually hide some entities [6977a0e]
- ✨ Interaction to control manual groups&#x27; thickness [fe3ac06]
- ✨ More valid inputs for manipulation [480b14f]
- ✨ Mark manual groups with 🔗 [c1ecaa6]
- ✨ Frames for Filtered entities appear on aggregations [21ea801]
- ✨ New representation for &quot;selected by proxy&quot; [8a91f59]
- ✨ Different selection with shift+click for manipulation [4f49127]
- ✨ Delete single manual group [ee61254]
- ✨ Allow filtering by aggregated entity [509c356]

### Changed

- ♻️ Made user knowledge section serialize itself to simplify future new implementations [a068df1]
- 🎨 Removed unused &quot;selections&quot; variable [e8fb4d8]
- 🎨 Clean views.py order of error checks [5eba41b]
- ♻️ Moved manual groups logic to Python [11d55cf]
- 🎨 Renamed yColor to y_color [db26057]

### Fixed

- 🐛 Fixed z axis getting squished inside scene rectangle [f51e237]
- 🐛 Fixed manual color not showing [2a49bd2]
- 🐛 Fixed statements aggregation not getting aggr dims [35b2b5f]
- 🐛 Restored z axis optional [2bc4f56]
- 🐛 Fixed de-filtering not removing search box [4a931a9]
- 🐛 Fixed clear all search button [61ab572]
- 🐛 Fix aggregation details without split id [7043a7a]
- 🐛 Fix manual group id [165698d]

### Security

- 🔒 Changed ODBC connections to properly connect to the demo endpoint [d84e0cf]

### Miscellaneous

- 🩹 Outliers don&#x27;t interfere with layout anymore, appear inside expanded scene rectangle [ced0fcc]
- 🩹 Prevent computing cycles in manual groups [95cb18d]
- 🩹 Failsafe to avoid (short) cycles in manual groups [f614b33]

<a name="0.8.3"></a>

## 0.8.3 (2025-01-08)

### Added

- ✨ Control aggregation optional or not [f3ace0e]
- ✨ Using filtered characters as egos to straighten the layout [9b1428d]

### Fixed

- 🐛 Fixed aggregation line in the middle of relationships [7dceec9]
- 🐛 Fixed group order miscalculation [1604692]

### Miscellaneous

- 🚧 Straighten ego lines with a weight method [d857cca]
- 🚧 Compacting layout by forcing egocentric groups on filtered entities [a88955e]
- 🚧 Modifiable &quot;layout order&quot; [6c525c0]
- 🔀 Merge experimental-layout into backend [2b3e930]

<a name="0.8.2"></a>

## 0.8.2 (2025-01-08)

### Added

- ✨ Possibility to manually create groups that supercede display [91f5b7c]
- ✨ Differenciating non-aggregated and aggregated entities [2ca2724]
- ✨ All groups with single scene agglomerated in the same area [c27ce6e]

### Changed

- ⚡ Removed useless label COALESCE [2ab3c87]
- ♻️ Changed how selecting aggregation selects aggregated nodes [a422a00]
- ⚡ Removed short loading when expanding scenes [9e96914]
- 🍱 Keeping &quot;stamps&quot; in hal dataset, could be useful for some selections [8ab3de5]
- ⚡ Removed useless &quot;dimensions&quot; built for nested scenes [9d87666]
- 👽 Changed user session graph to copy of dataset [ccf23a3]
- 💄 Linked scene padding to relevant variables [c1995bd]
- 💄 Reduced line opacity to increase readability of crossings [2f1bede]

### Fixed

- 🐛 Fixed line thickness in nested scenes [60a00f7]
- 🐛 Fix color in nested scene [f66604e]

### Miscellaneous

- 🔨 Add command to delete user [71bc36d]
- 🚧 WIP Thickness [e531fce]
- 📝 Document alternate ways to handle optional aggr [e6719b2]
- 📝 Add TODO [3451196]

<a name="0.8.1"></a>

## 0.8.1 (2024-12-12)

### Added

- ✨ Specific implementation for SKOS Concepts [4746fb9]
- ✨ Line tooltip displays aggregation [531c2f7]
- ✨ Color takes into account timed aggregations [5a716c2]
- ✨ Aggregator optional, creates a &quot;no_info&quot; group [b27b3d4]
- ✨ Using session to restore last opened dataset [27e8fb0]

### Changed

- 🎨 Use own methods for triples generation [9993c62]
- 🍱 Inria team keywords aligned on the skos implementation [1165072]
- 🍱 Specific treatment for unclassified keywords [00baa51]
- ♻️ Adjustable constant for X width [bcce37b]
- 💄 Removed no_aggr from legend color [3e03a67]
- ♻️ Refactored hardcoded 195px to variable in CSS and JS [552e337]
- 💄 Moved all style constants to the same file [27df59d]
- ♻️ Linked appearance circle size to scene width [0b3c90a]
- ♻️ Scene height as variable [2a60edd]
- 👽 Removed propertypath for base type [8e057f7]
- 🎨 Fix variable name [7941ea6]
- ♻️ Fully removed old aggregators in js [692fc7a]
- 🍱 Handle team affiliation dates with radar [7d7efa2]
- 🍱 Keep only one rdfs:label per node [4aad858]
- ⚡ Removed filter entity union [339f713]
- ♻️ Proper get/set structure of session info [ec23748]
- ♻️ Get session from hsl [2c4d162]
- ♻️ Refactored datasets to differentiate name and uri [b84cd47]

### Fixed

- 🐛 Double click on background only resets selected [32670dc]
- 🐛 Fix Empty color name or agg menu [c5b1de6]
- 🐛 Handle affiliation present then absent and vice versa [f109939]
- 🐛 Fix username used for entity details [4f61c42]
- 🐛 Fix username for edge details [cba9a31]

### Security

- 🔒 Use env variable in dataset_generation&#x27;s old scripts [a60e14d]

### Miscellaneous

- 📝 Documented style/scene variables [010770e]

<a name="0.8.0"></a>

## 0.8.0 (2024-12-02)

### Added

- ✨ Added support for rdf Statements using additional properties [d4b7003]
- ✨ Use session in all queries [70906ed]
- ✨ Enforce session creation on startup [a3fc077]
- 🔊 move debug logs for post request [5e90347]

### Changed

- 🍱 Changed inria-hal-aurehal dataset generation to create RDF Statements [91e56fa]
- 🎨 Clean code [8918362]
- 🍱 temporarily removed sameAs from expand graph [83c7570]
- ⚡ VALUES instead of binding ?n [dbad398]
- 🏗️ Refactored scene generation and aggregators with python objects [5600c73]
- 🏗️ Refactored main queries as POST [771d1d6]
- 💄 Prevent appearance circles from obstructing clicks on scene [de3792d]

### Fixed

- 🐛 Fix base type not changed in the right place [3c7c2ce]
- 🐛 Fix username used in all queries [3020635]
- 🐛 Fix aggregation label [41c6c04]
- 🐛 Fix dimensions [88d99f0]
- 🐛 restore loading [b199075]

### Security

- 🔒 Added env variable for Virtuoso login info and default values [32b34e2]
- 🔒 Moved SPARQL endpoint to ENV variable [3e7fa22]

### Miscellaneous

- 🧑‍💻 Added command to import default datasets [f7bac34]
- 🚧 Passing username argument through methods [b80da56]
- 🚧 Base for the session graph [259683b]
- 📝 update changelog [c5fec09]

<a name="0.7.6"></a>

## 0.7.6 (2024-11-19)

### Added

- ✨ Date selector on X axis (WIP) [ee1d094]
- ✨ Util methods to trigger options menu programmatically [232e2c5]
- ✨ support inference (see notes) [359f1b1]

### Changed

- 💄 Fixed loading [17a7e32]
- 🍱 upgrade city_s processing [4a4fb57]
- 💄 Modified triggers of loading [1cfc96b]
- 🍱 Dataset geo expansion script adapted to inria-aurehal (WIP) [41d280b]
- 🍱 Dataset expansion script adapted to inria-aurehal [3d3bb88]
- 🍱 separated schema graph for new dataset [14e528e]
- ♻️ moved options to a new folder [c40492d]
- 🍱 new inria dataset generation based on xml-tei and aurehal [13d0375]

### Fixed

- 🐛 Fix search case-insensitive [624b80b]
- 🐛 Fix entity details for Z axis [252e378]
- 🐛 removed sameAs from inference causing performance issues [f820b9d]
- 🐛 fix brackets [fdac7e1]
- 🐛 reset base types on changing dataset [22ec9ab]

### Miscellaneous

- 🔐 moved secrets to .env [cc235fe]

<a name="0.7.5"></a>

## 0.7.5 (2024-10-25)

### Added

- ✨ Sorting options in summary [0ccc1e6]
- ✨ Option to force the display of outliers [a7402b5]

### Changed

- 💄 Smooth transition where appropriate [96565db]
- 🍱 Fix label in geo dataset [e3045c8]
- ♻️ Moved options to a modal with tabs [e886148]
- ♻️ Refactored help as proper modal [1d989be]
- 🎨 Clean variables [d47d3e6]
- 💄 Menu texts and styles [059f698]
- ♻️ Class for options menu [e1bf59e]

### Fixed

- 🐛 Close context menu on clicking background [58ab943]

<a name="0.7.4"></a>

## 0.7.4 (2024-09-24)

### Added

- ✨ Tracked keyword option sticks to bottom of search modal [89247bc]

### Changed

- 💄 Interactive property in details have a button instead of hyperlink [905d5af]
- 🎨 Cleaned a few todo tags [7d7362a]
- ♻️ Changed how colors are handled to avoid interfering with aggregation [de34c8b]
- 🎨 Clean code [bfa8bac]

### Removed

- 🔥 Delete legacy code [a0d982a]

### Fixed

- 🐛 Tracked keyword also visible in open scene [b65b4aa]
- 🐛 Cleaned dimensions [08aca96]

### Miscellaneous

- 🚀 Changed default sparql endpoint for tests [238f575]

<a name="0.7.3"></a>

## 0.7.3 (2024-09-17)

### Added

- ✨ Track a keyword like the old search in sources [2fac46b]
- ✨ Special property type for &quot;full text attributes&quot; [53f66d4]
- ✨ Checkbox to search literals [8fd2761]
- ✨ New search menu to search entities [70e999a]

### Changed

- ♻️ Searched boxes for entity now managed by search module [fabd57f]
- 🎨 Proper CSS for closing x instead of js [1a4e4d8]
- 🎨 Cleaned variables [1ff1d33]
- ⬆️ Bump python version to latest 3.12 [d8946e3]
- 💄 Small cross to delete aggregation [d95cb77]

### Removed

- 🔥 Cleaned unused code [60d8e12]

### Fixed

- 🐛 Fix closing x hovering [fe32eb7]
- 🐛 Stabilize search results appearing [5ca0185]
- 🐛 Fixed wrong date in nested scenes when aggregated x [4a46a4b]

### Security

- 🔒 Allow host 127.0.0.1 [b86d461]

<a name="0.7.2"></a>

## 0.7.2 (2024-09-10)

### Added

- ✨ Change axes by interacting with details [8c2e84b]

### Changed

- 🚨 Linting and setting logs [2365d6b]
- 🎨 Clean code [2fb455c]
- 🎨 Renamed &#x27;IRI&#x27; parameter to &#x27;uri&#x27; [96f4803]
- ♻️ Using uri instead of names as dict keys [a382fd5]
- ⚡ Added dimension type to avoid relying on union [bb4ae41]

### Fixed

- 🐛 Fixed drag [757b7f7]
- 🐛 Fixed entities clear [4c8f311]
- 🐛 Reintroduced help popup [e427423]
- 🐛 Fix entity details for aggregations [b5def4b]
- 🐛 Fix sidebar interaction with legend [37d6be5]

<a name="0.7.1"></a>

## 0.7.1 (2024-08-27)

### Added

- ✨ Selected entity details [58c13fc]
- ✨ Articles details in the side bar [ce3720f]
- ✨ Options menu for clear buttons [7a43e94]

### Miscellaneous

- 📝 Changelog [4463bc2]

<a name="0.7.0"></a>
## 0.7.0 (2024-08-27)

### Changed

- 💄 Separated z selector and displays controllers [7ce4644]
- 🚚 Renamed selectors [a1e3dbd]
- 🏗️ Complete dimension selector overhaul [745b079]

### Fixed

- 🐛 Fixed time glyph getting dimension name [29e63cd]
- 🐛 Fixed scenes expanding too wide [1f331b9]
- 🐛 Fixed intros moving too far [77bd0f8]
- 🐛 Fixed literal properties [4684f2f]
- 🐛 Fixed 1998 ACM Keywords base level [f815dd3]

### Miscellaneous

- 🩹 Fixed edge details, to be improved [19755f7]


<a name="0.6.9"></a>
## 0.6.9 (2024-07-10)

### Added

- ➕ Add dependencies update npm lock [361185a]
- ✨ Color by property of aggregation [14f1681]

### Changed

- 📌 Generate Piplock [3441a6e]
- ♻️ Separated inria_hal generation [8cd309e]
- 🍱 Regenerate datasets [5e6838c]
- ♻️ Moved color query inside aggregation if one is present [e7c0299]
- ♻️ Cleaned SPARQL variables [c3456ae]
- ⚡ Replaced IF BOUND with COALESCE [2909b40]

### Removed

- 🔇 Muted logs and set changelogs [7b870f3]

### Fixed

- 🐛 Fix time aggr [1605ee9]
- 🐛 Fixed search keywords [b5190e5]
- 🐛 Fixed collapsing scene when another has been expanded [936072e]
- 🐛 Fixed expanding scene in time glyph [ec7b354]
- 🐛 Fixed interaction between x axis + time glyph + expanding scene [ce6bfc8]
- 🐛 Sorting dimensions [2a4e19a]
- 🐛 Fixed time glyph aggregated nodes [5b17450]
- 🐛 Fixed dimension resetting colors [c4d2b61]
- 🐛 Fixed variables [e3feb9c]
- 🐛 Fixed color selector when removing aggregation [d28c254]
- 🐛 Fixed intro overlaps with scenes [3ac5a31]
- 🐛 Fixed terms for entities in nested scene (still unused) [ce4d05a]

### Miscellaneous

- 📝 Update README [d9b6e8b]
- 📝 Documented dataset generation scripts [0131079]
- 🔨 New keyword extraction in data expansion script [d35878e]
- 🩹 Limited visible edges to avoid flooding the display [fe9bea0]


<a name="0.6.8"></a>
## 0.6.8 (2024-06-17)

### Added

- ✨ More complex keyword searching in entities [64e186b]
- ✨ Selected entities now make their aggregated level selected [b5738f4]
- 🔊 Proper log debug levels [11c2098]

### Changed

- 💄 Fixed placement of &quot;No Data&quot; [d2c6d1c]
- ♻️ Separated updating summary data and drawing it [ced12ad]
- 🗃️ New data enrichment script for inria hal dataset [71df507]
- ⚡ Optimized selection checks with Array.some() [433e3e7]
- 🗃️ New fields in the inria dataset [114ab23]

### Fixed

- 🐛 Fixed color legend size [715f46f]
- 🐛 Fixed search on empty keyword [0ced604]
- 🐛 Fixed some lines appearing on top of objects they shouldn&#x27;t [3e7a9e2]
- 🐛 Fixed opening scenes linked to aggregated y [6728bda]


<a name="0.6.7"></a>
## 0.6.7 (2024-06-10)

### Added

- ✨ Allowed filtering on aggregated entity [c6ed736]
- ✨ Reintroduced colors on another button [1fb922a]
- ✨ Add button to reset selection [867d35a]

### Changed

- 💄 Changed name of &quot;search in sources&quot; [c3efa63]
- ⚡ Apply limit of visible elements on entities [0c28b7b]
- ♻️ Changed how barchart is called and added a way to forgo its drawing if the response arrives late [cd0f670]

### Fixed

- 🐛 Fixed opening big aggregated scenes [dd0234f]
- 🐛 Fixed aggregation in z axis [ea7c47f]
- 🐛 Fixed selection interaction with barchart [e006aa9]
- 🐛 Fixed sources not displayed for aggregated nodes [2167c02]

### Miscellaneous

- 🗑️ Moved code from original implementation to a &quot;legacy&quot; directory [4abf9f5]


<a name="0.6.6"></a>
## 0.6.6 (2024-05-30)

### Added

- ✨ Aggregation relying on SPARQL instead of Python [2d7014e]
- ✨ Allow literal property on x axis [9d210de]

### Fixed

- 🐛 Fixed number of relationships in barchart [0f0cec9]
- 🐛 Fixed id of entities in barchart to allow proper interactions [7e3620a]
- 🐛 Fixed number of relationship in filtered term box [32af1a8]


<a name="0.6.5"></a>
## 0.6.5 (2024-05-15)

### Added

- ✨ Barchart works on an independent query and represents the difference between real data and displayed visualization [83a83ee]
- ✨ Search in sources and entities separated [236f26d]

### Changed

- ♻️ Changed filtered entities to dict to have data to fall back on [988759c]

### Fixed

- 🐛 Fixed conflicts in dimensions selected [d307546]
- 🐛 Fixed nNested not correct when using search in entities [8bc1a29]
- 🐛 Fixed articles not added anymore [51c4a5a]
- 🐛 Fixed aggregation bug [2361cba]
- 🐛 Fixed interactions with lines [05cd2e6]
- 🐛 Fixed searched term confused with y dimension [6dc489e]
- 🐛 Fix inner x axis bars [91a48d8]

### Miscellaneous

- 💡 Commented new generator class [19c9203]


<a name="0.6.4"></a>
## 0.6.4 (2024-05-06)

### Added

- ✨ Filter entities based on RDF Store data [c60350b]
- ✨ Addded sliding window time aggregator [ce91065]

### Fixed

- 🐛 Fixed node for empty z dimension [485779b]
- 🐛 Fixed barchart selector [56d9db2]
- 🐛 Fixed aggregation in z broken y axis [f3e2e3c]
- 🐛 Fixed aggregation in z [8a1f9cd]


<a name="0.6.3"></a>
## 0.6.3 (2024-05-02)

### Added

- ✨ Aggregating nodes from backend data [c0f299e]
- ✨ Get aggregations details from backend [620cde4]

### Removed

- 🔥 Deleted code related to SQL aggregator [48a608b]

### Fixed

- 🐛 Allowed edge node to be used in one of the dimensions (displays its label) [6a262a7]
- 🐛 Fixed time glyph not showing active selection [b7f9001]
- 🐛 Changed aggregator to work with dictionaries [f7ac121]
- 🐛 Changed scene expanding code execution to return to the original method (reverted 62bcdae) [f2907f6]
- 🐛 Fixed lines inside open scenes broken in split storylines [d926bb9]


<a name="0.6.2"></a>
## 0.6.2 (2024-04-29)

### Added

- ✨ Time Split now possible on additional dimension different from x,y,z [e8eab25]

### Changed

- ♻️ Removed conversion to dictionary back and forth [ef17e62]
- ♻️ Moved edge limit to query parameter [9bfd098]

### Fixed

- 🐛 Cleaned id uris in intros [317cd22]
- 🐛 Fixed usage of URI in display dim [5eb6815]
- 🐛 Fixed x labels [30cdad4]
- 🐛 Fixed dimension labels different from parameter [7a314d8]
- 🐛 Fixed incomplete query results [4ba8c07]
- 🐛 Fixed intro position [2642d3d]

### Miscellaneous

- 🥅 Implemented HTTP BAD_REQUEST for missing non optional parameters [cde6188]


<a name="0.6.1"></a>
## 0.6.1 (2024-04-26)

### Added

- ✨ Expand scenes with the new backend [b194fcf]
- 🔊 Alert when one axis doesn&#x27;t have any dimension available [9a9483b]
- ✨ Possibility to show errors on the UI [6565a77]

### Changed

- 🚚 Disambiguated &#x27;get_data&#x27; url into &#x27;get_dimensions&#x27; [60b3d16]

### Fixed

- 🐛 Removed duplicate scenes by using sets in hypergraph [e8dc22c]


<a name="0.6.0"></a>
## 0.6.0 (2024-04-26)

### Changed

- 🗃️ SPARQL query builder for creating the hypergraph [134a134]
- 🗃️ New data generation script to generate rdf data [ddd3dc7]


<a name="0.5.1"></a>
## 0.5.1 (2024-04-19)

### Changed

- ⚡ Reduced updateScroll to the storylines on screen [2b90e8f]
- ⚡ Changed updateSelected to be called only once for all storylines. Reducing the amount of D3 selections [2f9f7c2]
- ⏪ Relaxed some of the forced placement to avoid creating giant empty charts [90b87bf]

### Fixed

- 🐛 Fixed lines and points in time glyph after filter [7d8059a]
- 🐛 Fixed lines and points in time glyph [d49f6cc]
- 🐛 Restrained split storylines character placement a bit more [8829b28]
- 🐛 Fixed placements of time glyph [3f293c0]
- 🐛 Fixed placement for horizontal scrollbar [e3dec17]
- 🐛 Fixed placements for split timeline without geometry [8866d25]


<a name="0.5.0"></a>
## 0.5.0 (2024-04-18)

### Added

- ✨ Create chart for scenes without elements in selected time-glyph dimension [29a19e6]
- ✨ Geometry drawing and proper interactions for time glyphs [4524c61]

### Removed

- 🔥 Deleted remaining GSL code [6498a45]

### Fixed

- 🐛 Fixed appearance in the same place in all clones of split storyline [5ca5cb0]


<a name="0.4.7"></a>
## 0.4.7 (2024-04-17)

### Added

- ✨ Allow splitting storylines along dimension [69811dc]

### Fixed

- 🐛 Fixed Sidebar not initializing properly [bdf3b43]


<a name="0.4.6"></a>
## 0.4.6 (2024-04-15)

### Added

- ✨ Adapt split view to handle time-glyph with new selectors [6ab8cd3]

### Breaking changes

- 💥 Changed geometry selectors [18008cd]
- 💥 Changed geometry selectors [1916377]

### Removed

- 🔥 Deleted old geometries selectors [3b1ac83]

### Fixed

- 🐛 Time glyph properly updates when changing dataset [93353a7]
- 🐛 Fixed vertical shift [c18b9c1]
- 🐛 Fixed x axis extra not moving [23ad980]
- 🐛 Changed coordinated view for new geometries selectors [ae16d73]


<a name="0.4.5"></a>
## 0.4.5 (2024-04-12)

### Changed

- ♻️ Multiple storylines panel is generic enough to be used as default [a031da0]

### Removed

- 🔇  [0b11002]

### Fixed

- 🐛 Handle nested scenes in multiple storyline [d9e22a6]
- 🐛 Fixed chart not properly updating size when collapsing scene close to top border [62bcdae]


<a name="0.4.4"></a>
## 0.4.4 (2024-04-12)

### Added

- ✨ Scrollbars properly interact with multiple storylines [0ccc526]
- ✨ Multiple storylines can appear [da50b67]

### Changed

- ♻️ Higher level object to contain storylines [da4d9b7]

### Fixed

- 🐛 Fixed view mode buttons text [d55e1fa]
- 🐛 Fixed cluster glyph breaking coordinated view [93dba0c]

### Miscellaneous

- 💩 Moving towards time-glyph geometry [f51b2eb]


<a name="0.4.3"></a>
## 0.4.3 (2024-04-11)

### Breaking changes

- 💥 Proper placement of containers with grids, breaks coordinated view links to geometry [8fb07e9]

### Removed

- 🔇  [fa98396]

### Fixed

- 🐛 Restored Coordinated View links [0d3f8cd]


<a name="0.4.2"></a>
## 0.4.2 (2024-04-10)

### Changed

- ♻️ Introduced skeleton for generic divId in geometry panels [479e8b9]
- 🎨 Introduced subdirectories of vis [8854326]
- ♻️ Introduced proper hierarchy for geometry panel [f3c35c1]
- 🎨 Proper names for view objects [5f9d71c]
- 🎨 Returned to automatic init when no parameters [78c75ae]


<a name="0.4.1"></a>
## 0.4.1 (2024-04-10)

### Changed

- ♻️ Moved much of chart&#x27;s content up one level [4bc6602]
- 🎨 Aligned split functions on chart [7718d22]
- ♻️ Created intermediary level for view [0a6d789]
- ♻️ Moved barchart in sidebar [95de4b8]
- ♻️ Moved Split View up one level [7847909]
- ♻️ Changed Time Glyph to use even more main code [0d5fd6b]
- ♻️ External class to manage views [d2a4829]
- ♻️ Changed Time Glyphs to use main code where trivial [ac7cdd6]

### Fixed

- 🐛 Solved coordinated view handling links outside open scene [ab1f880]

### Miscellaneous

- 💩 Skeleton for time-glyph [0a705e1]


<a name="0.4.0"></a>
## 0.4.0 (2024-04-08)

### Added

- ✨ Imported GSL Time Glyph as separate URL and code base [2125039]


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


