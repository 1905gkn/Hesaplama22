#!/usr/bin/env bash
set -euo pipefail

node scripts/patch-mekik-common-latest-context-v1.mjs
node scripts/patch-mekik-viewer-stability-v1.mjs
node scripts/patch-mekik-front-glb-v2.mjs
node scripts/patch-common-mekik-front-glb-v1.mjs
node scripts/patch-remove-legacy-mekik-front-runtime-v1.mjs
node scripts/patch-common-system-isolation-v1.mjs
node scripts/patch-common-mekik-view-colors-v1.mjs
node scripts/patch-heavy-viewers-on-demand-v1.mjs
node scripts/patch-uniform-system-banner-v95.mjs
node scripts/patch-common-layout-theme-v96.mjs
node scripts/patch-runtime-authority-v2.mjs
node scripts/patch-module-access-common-v98.mjs
node scripts/patch-common-b2b-input-card-v100.mjs
node scripts/patch-common-mekik-input-card-v101.mjs
node scripts/patch-b2b-3d-save-height-v103.mjs
node scripts/patch-uniform-color-controls-v1.mjs
node scripts/patch-uniform-common-picker-height-v1.mjs
node scripts/patch-sidebar-order-v100.mjs
node scripts/patch-free-drag-distance-v104.mjs
node scripts/verify-runtime-authority-v2.mjs
node scripts/verify-common-runtime-cleanup-v109.mjs
node scripts/verify-b2b-collection-products-v110.mjs
node scripts/patch-dist-version-badge-position-v1.mjs
node scripts/verify-inventory-systems-v112.mjs
node scripts/verify-product-code-rules-v322.mjs
node scripts/verify-uniform-system-banner-v95.mjs
node scripts/patch-b2b-collection-behavior-v109.mjs
node scripts/patch-common-system-previews-v115.mjs
node scripts/verify-common-system-previews-v115.mjs
node scripts/verify-b2b-detail-source-v134.mjs
node scripts/verify-b2b-levels-v121.mjs
node scripts/verify-unified-rack-registry-v116.mjs
node scripts/patch-common-layout-zoom-crisp-v126.mjs
node scripts/verify-common-layout-zoom-crisp-v126.mjs
node scripts/verify-common-layout-physical-scale-v127.mjs
node scripts/patch-pdf-upright-visibility-v129.mjs
node scripts/verify-pdf-upright-visibility-v129.mjs
node scripts/patch-independent-performance-v133.mjs
node scripts/patch-layout-performance-v135.mjs
node scripts/verify-layout-runtime-v135.mjs
node scripts/verify-independent-project-v133.mjs
node scripts/verify-delete-saved-types.mjs
node scripts/verify-api-proxy.mjs
node scripts/patch-rack-detail-snapshot-v135.mjs
node scripts/verify-rack-detail-snapshot-v135.mjs
node scripts/patch-plan-annotations-v136.mjs
node scripts/verify-plan-annotations-v136.mjs
node scripts/patch-screen-session-v136.mjs
node scripts/patch-common-konsol-controls-v137.mjs
node scripts/patch-common-wall-fit-v138.mjs
node scripts/patch-common-zoom-header-v139.mjs
node scripts/patch-pdf-layout-margin-v140.mjs
node scripts/patch-pdf-tight-fit-v141.mjs
node scripts/patch-pdf-page-ruler-v142.mjs
node scripts/verify-screen-runtime-v136.mjs
node scripts/patch-plan-detail-v143.mjs
node scripts/verify-plan-detail-v143.mjs
node scripts/patch-type-colors-v144.mjs
node scripts/verify-type-colors-v144.mjs
node scripts/patch-shared-feet-performance-v146.mjs
node scripts/verify-shared-feet-runtime-v146.mjs
node scripts/patch-idle-dom-performance-v147.mjs
node scripts/patch-static-selection-v148.mjs
node scripts/verify-rack-gap-search-v148.mjs
node scripts/patch-static-deselection-v149.mjs
node scripts/patch-plan-toolbar-v150.mjs
node scripts/patch-b2b-accessory-floor-levels-v151.mjs
node scripts/verify-travers-calculator.mjs
node scripts/verify-rack-travers-selection.mjs
node scripts/verify-travers-injection.mjs
node scripts/patch-travers-calculator.mjs
node scripts/patch-shared-camera-panel.mjs
node scripts/patch-tray-calculator.mjs
node scripts/verify-tray-calculator.mjs
node scripts/patch-common-ui.mjs
node scripts/patch-plan-snapshot.mjs
node scripts/patch-section-print.mjs
node scripts/verify-konsol-workbook.mjs
node scripts/verify-konsol-levels.mjs
node scripts/verify-konsol-render-budget.mjs
node scripts/verify-konsol-plan-products.mjs
node scripts/patch-konsol-workbook.mjs
node scripts/patch-stable-rack-catalog.mjs
node scripts/patch-dimension-drag.mjs
node scripts/patch-all-section-systems.mjs
node scripts/verify-all-section-systems.mjs
node scripts/patch-multi-area.mjs
node scripts/patch-section-identity.mjs
node scripts/verify-section-identity.mjs
node scripts/patch-native-technical-sections.mjs
node scripts/verify-native-technical-sections.mjs
node scripts/verify-multi-area.mjs
node scripts/verify-mr-custom-detail.mjs
node scripts/verify-dimension-drag.mjs
node scripts/verify-stable-rack-catalog.mjs dist/server/index.js
node scripts/verify-common-performance.mjs dist/server/index.js
node scripts/konsol-preview-v526.mjs
node scripts/consistent-preview-v527.mjs source
node scripts/konsol-label-controls-v529.mjs source
node scripts/section-camera-zoom-v575.mjs source
node scripts/build-shared-three.mjs
node scripts/patch-free-selection-v145.mjs
node scripts/verify-free-selection-v145.mjs
node scripts/patch-common-workflow-screens.mjs
node scripts/patch-layout-budget-v152.mjs
node scripts/verify-layout-budget-v152.mjs
node scripts/patch-drag-isolation-v153.mjs
node scripts/verify-drag-isolation-v153.mjs
node scripts/patch-distance-labels-v154.mjs
node scripts/patch-project-catalog-v155.mjs
node scripts/patch-project-records-v156.mjs
node scripts/patch-project-start-v157.mjs
node scripts/patch-drawing-catalog-v158.mjs
node scripts/patch-rack-label-v160.mjs
node scripts/patch-common-ui-v161.mjs
node scripts/patch-mekik-summary-v162.mjs
node scripts/patch-layout-accessories-v165.mjs
node scripts/patch-customize-performance-v166.mjs
node scripts/patch-layout-pan-v168.mjs
node scripts/patch-barrier-center-v169.mjs
node scripts/patch-project-isolation-v170.mjs
node scripts/patch-seismic-style-v172.mjs
node scripts/patch-repeat-tool-v173.mjs
node scripts/patch-seismic-center-v174.mjs
node scripts/patch-mixed-join-v176.mjs
node scripts/patch-customize-ui-v178.mjs
node scripts/patch-regions-repeat-v179.mjs
node scripts/patch-audit-fixes-v184.mjs
node scripts/patch-mixed-layout-v186.mjs
node scripts/patch-b2b-default-clearance-v187.mjs
node scripts/patch-pdf-auto-layout-v188.mjs
node scripts/patch-free-area-preserve-v189.mjs
node scripts/patch-layout-agent-v188.mjs
node scripts/patch-customize-save-v203.mjs
node scripts/patch-column-collision-v204.mjs
node scripts/patch-wallless-workspace-v205.mjs
node scripts/patch-pallet-clean-v206.mjs
node scripts/patch-pallet-palette-v207.mjs
node scripts/patch-top-palette-v208.mjs
node scripts/patch-opening-perf-v209.mjs
node scripts/patch-lane-contour-v210.mjs
node scripts/patch-b2b-contour-v211.mjs
node scripts/patch-common-perf-v212.mjs
node scripts/patch-mr-speed-v213.mjs
node scripts/verify-mr-speed-safe-replacement-v567.mjs
node scripts/patch-floating-tools-v214.mjs
node scripts/patch-seismic-color-v215.mjs
node scripts/patch-tool-menus-v216.mjs
node scripts/patch-selection-menu-v217.mjs
node scripts/patch-sidebar-auto-v218.mjs
node scripts/patch-center-menus-v219.mjs
node scripts/patch-canvas-height-v220.mjs
node scripts/patch-ruler-extension-v221.mjs
node scripts/patch-shortcuts-v222.mjs
node scripts/patch-pointer-canvas-v223.mjs
node scripts/patch-add-rack-menu-v224.mjs
node scripts/patch-wall-guides-v225.mjs
node scripts/patch-shortcut-b2b-v226.mjs
node scripts/patch-area-width-v227.mjs
node scripts/patch-actual-walls-v228.mjs
node scripts/patch-unit-status-v229.mjs
node scripts/patch-bulk-output-v230.mjs
node scripts/patch-no-auto-rack-v231.mjs
node scripts/patch-bulk-mixed-v232.mjs
node scripts/patch-single-preview-v233.mjs
node scripts/patch-section-variants-v234.mjs
node scripts/patch-scan-join-v235.mjs
node scripts/patch-symbol-space-v236.mjs
node scripts/patch-tunnel-manual-v237.mjs
node scripts/patch-customize-width-v238.mjs
node scripts/patch-shared-b2b-geometry-v239.mjs
node scripts/patch-join-marquee-v240.mjs
node scripts/patch-variant-cuts-v235.mjs
node scripts/patch-save-recovery-v241.mjs
node scripts/verify-save-errors-v241.mjs
node scripts/patch-floor-pitch-v242.mjs
node scripts/patch-rack-array-v243.mjs
node scripts/patch-shared-save-v244.mjs
node scripts/patch-shared-fill-v245.mjs
node scripts/patch-uniform-feet-v246.mjs
node scripts/patch-mekik-freeze-v247.mjs
node scripts/patch-layout-speed-v248.mjs
node scripts/patch-rack-alignment-v249.mjs
node scripts/patch-alignment-help-v250.mjs
node scripts/patch-mr-tray-clean-v251.mjs
node scripts/patch-mr-span-v252.mjs
node scripts/patch-new-project-lock-v253.mjs
node scripts/patch-site-localization-v202.mjs
node scripts/patch-copy-all-v254.mjs
node scripts/patch-shared-stations-v255.mjs
node scripts/patch-wall-alignment-v256.mjs
node scripts/patch-first-point-v257.mjs
node scripts/patch-output-viewport-v258.mjs
node scripts/patch-tunnel-red-v259.mjs
node scripts/patch-interaction-speed-v260.mjs
node scripts/patch-history-speed-v261.mjs
node scripts/patch-section-order-speed-v262.mjs
node scripts/patch-output-tight-frame-v263.mjs
node scripts/patch-measure-pin-observers-v264.mjs
node scripts/patch-joined-members-v265.mjs
node scripts/patch-drag-members-v266.mjs
node scripts/patch-selection-motion-v267.mjs
node scripts/patch-anchor-measure-v268.mjs
node scripts/patch-pin-toggle-v269.mjs
node scripts/verify-top-plan-import.mjs
node scripts/verify-top-plan-strokes.mjs
node scripts/inject-top-plan-import.mjs
node scripts/patch-upright-consistency-v270.mjs
node scripts/patch-history-open-v271.mjs
node scripts/patch-history-layout-v272.mjs
node scripts/patch-solid-shared-feet-v273.mjs
node scripts/patch-end-frames-v274.mjs
node scripts/verify-end-frames-v274.mjs
node scripts/patch-report-localization-v275.mjs
node scripts/verify-localization-preserved.mjs dist/server/index.js
node scripts/patch-upright-paint-v276.mjs
node scripts/patch-barrier-scan-v277.mjs
node scripts/patch-report-options-v278.mjs
node scripts/patch-pdf-plan-clean-v279.mjs
node scripts/patch-pallet-capacity-v280.mjs
node scripts/patch-section-capacity-v281.mjs
node scripts/patch-report-project-name-v282.mjs
node scripts/patch-direct-vector-pdf-v283.mjs
node scripts/patch-mixed-row-choice-v284.mjs
node scripts/patch-native-faithful-pdf-v285.mjs
node scripts/patch-output-performance-measures-v286.mjs
node scripts/patch-pallet-separation-v287.mjs
node scripts/patch-bulk-join-restore-v288.mjs
node scripts/patch-konsol-snapshot-sync-v289.mjs
node scripts/patch-section-viewer-loader-v290.mjs
node scripts/patch-section-right-drag-v291.mjs
node scripts/patch-section-held-wheel-v292.mjs
node scripts/patch-detail-held-wheel-v293.mjs
node scripts/patch-common-main-mouse-v294.mjs
node scripts/patch-main-wheel-page-scroll-v295.mjs
node scripts/patch-compact-extension-v296.mjs
node scripts/patch-scan-join-end-direction-v297.mjs
node scripts/patch-selected-block-join-v298.mjs
node scripts/patch-rigid-block-join-v299.mjs
node scripts/patch-join-click-or-drag-v300.mjs
node scripts/patch-output-array-v301.mjs
node scripts/patch-area-save-validation-v302.mjs
node scripts/patch-visible-collision-v303.mjs
node scripts/patch-save-error-marker-v304.mjs
node scripts/patch-pallet-variant-label-v305.mjs
node scripts/patch-variant-label-spacing-v306.mjs
node scripts/patch-original-letter-tunnel-v307.mjs
node scripts/patch-tunnel-only-edits-v308.mjs
node scripts/patch-tunnel-source-letter-v309.mjs
node scripts/patch-customize-ui-entry-v310.mjs
node scripts/patch-super-password-v312.mjs
node scripts/patch-scan-delete-protections-v313.mjs
node scripts/patch-project-list-lazy-v315.mjs
node scripts/patch-project-display-persistence-v325.mjs
node scripts/patch-history-record-number-v326.mjs
node scripts/patch-project-font-scope-v327.mjs
node scripts/patch-measure-restore-v328.mjs
node scripts/patch-font-all-inline-v329.mjs
node scripts/patch-independent-measure-position-v330.mjs
node scripts/patch-free-area-length-input-v331.mjs
node scripts/patch-autofill-preview-v332.mjs
node scripts/patch-alignment-toggle-v333.mjs
node scripts/patch-foot-center-offset-v334.mjs
node scripts/patch-mr-geometry-join-v335.mjs
node scripts/patch-extension-smooth-v336.mjs
node scripts/patch-foot-protection-ownership-v337.mjs
node scripts/patch-protection-first-start-v338.mjs
node scripts/patch-no-mr-foot-protection-v339.mjs
node scripts/patch-wall-editor-toggle-v340.mjs
node scripts/patch-save-output-perf-v341.mjs
node scripts/customer-share-v431.mjs
node scripts/plan-marks-v480.mjs
node scripts/verify-plan-marks-v480.mjs
node scripts/emit-static-index-v1.mjs
node scripts/verify-idle-dom-runtime-v147.mjs dist/index.html
node scripts/split-runtime-assets-v152.mjs

node scripts/web-push-v440.mjs
node scripts/mobile-readability-v441.mjs

node scripts/notification-center-v442.mjs

node scripts/verify-lane-detail-native.mjs
node scripts/verify-layout-3d.mjs
node scripts/verify-layout-3d-cad.mjs
node scripts/verify-drive-connector-contact.mjs
node scripts/verify-layout-accessories.mjs
node scripts/verify-layout-native-variants.mjs
node scripts/verify-customize-collection-z1.mjs
node scripts/verify-mekik-cad-seating.mjs
node scripts/verify-layout-clearances.mjs
node scripts/verify-layout-environment.mjs
node scripts/layout-3d-v443.mjs
node scripts/build-customer-view.mjs
node scripts/verify-customer-view.mjs

node scripts/verify-layout-batching-v463.mjs

node scripts/verify-protections-v464.mjs

node scripts/verify-mr-finishes-v468.mjs

node scripts/verify-layout-preparation-v469.mjs

node scripts/verify-prepared-cache-v470.mjs


node scripts/verify-forklift-navigation.mjs

node scripts/verify-forklift-fleet.mjs

node scripts/verify-forklift-commands.mjs

node scripts/rack-performance-v498.mjs
node scripts/verify-rack-performance-v498.mjs

node scripts/dimension-layout-v499.mjs

node scripts/finishes-v500.mjs
node scripts/joined-measurements-v501.mjs

node scripts/side-finishes-v502.mjs

node scripts/accessory-wall-clearance-v503.mjs

node scripts/column-extension-v504.mjs
node scripts/verify-column-extension-v504.mjs

node scripts/note-pins-v505.mjs
node scripts/column-continuation-v506.mjs
node scripts/wall-output-v507.mjs

node scripts/four-direction-gaps-v508.mjs
node scripts/verify-four-direction-gaps-v508.mjs

node scripts/free-wall-start-v509.mjs
node scripts/verify-free-wall-start-v509.mjs

node scripts/mekik-custom-pallet-v510.mjs
node scripts/verify-mekik-custom-pallet-v510.mjs

node scripts/mekik-last-pallet-min-v511.mjs
node scripts/verify-mekik-last-pallet-min-v511.mjs

node scripts/mekik-front-columns-v512.mjs
node scripts/verify-mekik-front-columns-v512.mjs

node scripts/draw-column-delete-v513.mjs
node scripts/verify-draw-column-delete-v513.mjs

node scripts/mekik-stepped-v514.mjs
node scripts/verify-mekik-stepped-v514.mjs

node scripts/mekik-terminal-rail-v515.mjs
node scripts/verify-mekik-terminal-rail-v515.mjs

node scripts/native-views-v516.mjs
node scripts/verify-native-views-v516.mjs

node scripts/terminal-support-v517.mjs
node scripts/verify-terminal-support-v517.mjs

node scripts/side-dimension-targets-v518.mjs
node scripts/verify-side-dimension-targets-v518.mjs

node scripts/end-ties-v519.mjs
node scripts/catalog-report-v520.mjs
node scripts/verify-catalog-report-v520.mjs

node scripts/drive-stepped-v521.mjs
node scripts/verify-drive-stepped-v521.mjs
node scripts/layout-consistency-v522.mjs
node scripts/verify-layout-consistency-v522.mjs
node scripts/depth-join-v523.mjs
node scripts/verify-depth-join-v523.mjs

node scripts/shared-depth-support-v524.mjs
node scripts/verify-shared-depth-support-v524.mjs

node scripts/layout-reliability-v525.mjs
node scripts/verify-layout-reliability-v525.mjs
node scripts/verify-konsol-preview-v526.mjs

node scripts/consistent-preview-v527.mjs
node scripts/verify-consistent-preview-v527.mjs

node scripts/konsol-label-controls-v529.mjs


node scripts/runtime-consistency-v530.mjs
node scripts/verify-runtime-consistency-v530.mjs

node scripts/preparation-v531.mjs
node scripts/verify-scene-preparation-v531.mjs
node scripts/verify-calculation-boot-v531.mjs

node scripts/cad-gpu-assets-v532.mjs
node scripts/preparation-v532.mjs
node scripts/verify-cad-facing-v532.mjs
node scripts/verify-cad-gpu-asset-v532.mjs

node scripts/drive-native-v534.mjs
node scripts/verify-drive-native-v534.mjs

node scripts/scene-session-v535.mjs
node scripts/verify-scene-session-v535.mjs

node scripts/drive-gpu-v537.mjs
node scripts/verify-drive-gpu-v537.mjs
node scripts/drive-static-v538.mjs
node scripts/verify-drive-static-v538.mjs
node scripts/render-copy-v540.mjs
node scripts/verify-render-copy-v540.mjs
node scripts/instance-view-v541.mjs
node scripts/verify-instance-view-v541.mjs
node scripts/localization-v542.mjs
node scripts/verify-localization-v542.mjs

node scripts/mekik-support-v546.mjs
node scripts/verify-mekik-support-v546.mjs
node scripts/mekik-controls-v547.mjs
node scripts/verify-mekik-channels-v547.mjs
node scripts/b2b-consistency-v549.mjs
node scripts/verify-b2b-consistency-v549.mjs
node scripts/dimension-presentation-v551.mjs
node scripts/verify-dimension-presentation-v551.mjs




node scripts/wall-distance-v552.mjs
node scripts/verify-wall-distance-v552.mjs

node scripts/verify-rack-label-size-v554.mjs
node scripts/free-wall-edit-v555.mjs
node scripts/project-viewers-v555.mjs
node scripts/verify-editor-workflow-v555.mjs
node scripts/rack-endpoint-alignment-v556.mjs
node scripts/verify-rack-endpoint-alignment-v556.mjs


node scripts/mekik-clearance-v557.mjs
node scripts/verify-mekik-clearance-v557.mjs

node scripts/initial-placement-v558.mjs
node scripts/verify-initial-placement-v558.mjs

node scripts/target-placement-v559.mjs
node scripts/verify-target-placement-v559.mjs

node scripts/area-copy-modal-v560.mjs
node scripts/verify-area-copy-modal-v560.mjs

node scripts/column-edit-lock-v561.mjs
node scripts/autofill-size-v562.mjs

node scripts/single-rack-type-v563.mjs
node scripts/verify-single-rack-type-v563.mjs dist/index.html
node scripts/row-label-size-v564.mjs

node scripts/viewer-version-v566.mjs
node scripts/browser-comments-v574.mjs
node scripts/verify-browser-comments-v574.mjs
node scripts/section-camera-zoom-v575.mjs
node scripts/verify-section-camera-zoom-v575.mjs
node scripts/local-performance-v577.mjs
node scripts/output-performance-v578.mjs
node scripts/output-performance-v579.mjs
node scripts/viewer-version-v580.mjs
node scripts/column-position-v580.mjs

node scripts/product-pagination-v581.mjs
node scripts/mr-label-size-v582.mjs
node scripts/verify-label-read-batch-v583.mjs
node scripts/collection-only-v584.mjs
node scripts/verify-collection-only-v584.mjs
node scripts/type-editor-preserve-v586.mjs
node scripts/detail-text-controls-v586.mjs
node scripts/verify-type-editor-v586.mjs dist/index.html
node scripts/verify-adaptive-render-v585.mjs
node scripts/verify-motion-budget-v580.mjs
node scripts/lazy-3d-areas-v587.mjs
node scripts/verify-collection-layout-v587.mjs
node scripts/barrier-selection-v588.mjs
node scripts/verify-barrier-selection-v588.mjs
node scripts/seismic-bounds-v589.mjs
node scripts/verify-seismic-bounds-v589.mjs dist/index.html
node scripts/output-timings-v590.mjs
node scripts/verify-product-flow-v590.mjs
node scripts/verify-output-capture-cache-v579.mjs
node scripts/section-dimensions-language-v591.mjs
node scripts/verify-section-language-v591.mjs dist/index.html
node scripts/customer-opening-v592.mjs
node scripts/verify-customer-opening-v592.mjs
node scripts/verify-galvanized-v593.mjs

node scripts/verify-upright-sides-v594.mjs

node scripts/verify-connectors-v596.mjs

node scripts/deep-levels-v598.mjs
node scripts/verify-deep-levels-v598.mjs

node scripts/pallet-weights-v599.mjs
node scripts/verify-pallet-weights-v599.mjs

node scripts/verify-deep-preview-v600.mjs

node scripts/b2b-frame-depth-v603.mjs
node scripts/verify-b2b-frame-depth-v603.mjs

node scripts/verify-inner-post-v605.mjs

node scripts/verify-end-pallet-weights-v606.mjs

node scripts/verify-deep-screen-detail-v607.mjs

node scripts/verify-drive-console-seat-v608.mjs
node scripts/free-rectangle.mjs
node scripts/rack-record-consistency.mjs
node scripts/verify-rack-record-consistency.mjs dist/index.html
node scripts/verify-project-products-v372.mjs dist/index.html
node scripts/drive-frame-capacity.mjs
node scripts/verify-drive-frame-capacity.mjs dist/index.html
node scripts/manual-straight-ties.mjs
node scripts/large-layout-render.mjs
node scripts/verify-symbol-space-v236.mjs
node scripts/verify-array-batch.mjs dist/index.html
node scripts/verify-layout-edit-index.mjs
node scripts/plan-foot-contour.mjs
node scripts/verify-group-placement-worker.mjs
node scripts/verify-narrow-layout-viewport.mjs
node scripts/verify-dense-motion.mjs dist/index.html
node scripts/other-project-menu.mjs
node scripts/foreign-project-copy.mjs
node scripts/verify-foreign-project-copy.mjs dist/index.html
node scripts/verify-audit-consistency.mjs dist/index.html
node scripts/rack-angle.mjs
node scripts/verify-rack-angle.mjs
node scripts/split-login-entry.mjs
node scripts/verify-browser-input.mjs
node scripts/verify-output-consistency.mjs
