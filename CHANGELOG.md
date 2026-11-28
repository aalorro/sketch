# Changelog

All notable changes to Sketchify are documented in this file.

## [2.2.0] - 2026-11-28

### Fixed
- **Neurographic style:** Replaced random line generation with edge-to-edge walks steered by source image edges — lines now trace the subject's contours with organic curves, thinner strokes, tighter blur, and improved color fidelity
- **Blind contour style:** Stronger multi-distance edge following with reduced drift so strokes actually trace the source image; grid-distributed start points for full canvas coverage instead of clustering in one half
- **Line technique:** Fixed edges array indexing bug (`edges[i*4]` → `edges[i]`) that caused a repeating quarter-image pattern across all styles and mediums

---

## [2.1.0] - 2026-08-19

### Added
- Info tooltip icons on all Physics engine parameters (Medium, Substrate, Technique, Finish) with detailed descriptions
- Medium button groups replacing dropdown selects for both Classic and Physics engines
- Dark substrate support: screen blending for black/dark paper so marks appear as lighter strokes

### Fixed
- Physics engine: marker, crayon, pastel, watercolor, charcoal were washed out or invisible — depositRate was never passed to GPU resolve shaders
- Classic engine: ink, marker, pen were visually identical — now each has distinct character (bleed, warmth, crispness)
- Classic engine: pencil, pastel, crayon looked the same — now differentiated by grain, smear, color, and contrast
- Crayon, pastel, and colored pencil now preserve original photo colors with saturation boost instead of monochrome
- Colorize toggle no longer strips color from crayon, pastel, and colored pencil mediums

### Changed
- Removed duplicate "physics-based medium simulation" preset section
- Black substrate baseColor darkened for true black appearance

---

## [2.0.0] - 2026-08-19

### Changed
- **TypeScript + Vite:** Complete rewrite from vanilla JS IIFE (`script.js`, 4052 lines) to 64 modular TypeScript files in `src/` with Vite build system
- **WebGPU Acceleration:** GPU-accelerated image processing via raw WebGPU compute shaders (WGSL) for Sobel, grayscale, color adjustments, smoothing, invert, and texture blending
- **WebGL2 Fallback:** Automatic fallback to WebGL2 fragment shaders when WebGPU is unavailable; CPU as final fallback
- **Code-Split GPU:** GPU renderer chunks (`webgpu-renderer`, `webgl2-renderer`) are lazy-loaded via dynamic import only when GPU acceleration is enabled
- **Style Modules:** All 28 render functions extracted into individual TypeScript modules with typed `RenderParams` interface
- **Dev Workflow:** `npm run dev` (Vite on port 8080) replaces `python -m http.server 8000`; Vite proxies `/api` to Flask server

### Technical Details
- 68 modules, 77KB main JS bundle (25KB gzipped), GPU chunks add 29KB (lazy-loaded)
- Zero TypeScript strict-mode errors
- All functionality preserved: 28 styles, 7 mediums, 6 brushes, compare slider, webcam, style grid, batch export, presets, undo/redo

---

## [1.3.0] - 2026-08-18

### Added
- **Try Sample Image:** New button loads a random image from the built-in `public/` gallery (5 images) so users can explore styles without uploading a file
- **Surprise Me:** New button randomizes all rendering parameters (style, medium, brush, intensity, stroke, smoothing, skip hatching, colorize, invert, contrast, saturation, hue shift, texture type & opacity) and re-renders instantly
- **Aligned Preview Panels:** Original and Rendered panels are now perfectly top-aligned side-by-side; progress bar and zoom/compare/surprise controls are shared below both panels

### Changed
- Preview section layout refactored from two independent columns to a unified column layout with shared bottom controls
- Future roadmap items moved to v1.4.0

---

## [1.2.5] - 2026-02-28

### Added
- **Style Grid:** New "Style Grid" button below the Style selector opens a modal showing all 27 styles as live 150×150px thumbnails rendered from the loaded image. Click any thumbnail to apply that style and close the modal.
- **SVG Export:** New "Download SVG" button vectorizes the current sketch using imagetracerjs (lazy-loaded from CDN on first use) and downloads a true-path `.svg` file. Works with both browser and server-rendered sketches.
- **Animate (WebM):** New "Animate (WebM)" button records a pixel-dissolve reveal animation of the sketch and downloads it as a `.webm` file via MediaRecorder. Duration configurable: 2, 3, or 5 seconds. Requires Chrome, Firefox, or Edge.
- **Webcam Capture:** New "📷 Capture from Webcam" button opens a camera modal with a live video feed. Click Capture to freeze the frame, Retake to go back to live video, or Use Photo to load the snapshot into Sketchify — identical workflow to clipboard paste. Camera stream is stopped automatically on modal close.

### Fixed
- **Compare overlay aspect ratio misalignment:** When a non-1:1 aspect ratio was selected, the left (original) half of the compare panel did not align with the sketch. The `compareCanvas` was missing `object-fit:contain`, causing it to stretch to fill the 1:1 container while the preview canvas letterboxed. Both canvases now scale identically.
- **Style Grid ignoring server rendering mode:** Clicking a thumbnail in the Style Grid always triggered canvas rendering even when server (OpenCV) mode was active. The click handler now checks `renderingEngine` and calls `renderCurrentImageWithOpenCV()` in server mode, matching the behaviour of all other controls.
- **Style Grid thumbnails always rendered via canvas in server mode:** In server mode the grid now POSTs a 512px square crop of the loaded image to the server for each style and displays the true server-rendered result as the thumbnail. The 7 canvas-only styles (Line Art, Cross-Contour, Scribble, Retro Pen, Graphite, Oil Painting, Watercolor) are hidden from the grid in server mode since the server does not support them. Falls back to the raw image if an individual server request fails.

### Technical Details
- `ALL_STYLES` array (27 entries) added as a module-level constant in `script.js` for use by the Style Grid
- `openStyleGrid()` async function renders thumbnails sequentially, yielding to the browser between each render to keep the UI responsive
- `loadImageTracer()` lazy-loads `imagetracerjs@1.2.6` from jsDelivr CDN; subsequent calls resolve immediately from the cached global
- Animation uses `HTMLCanvasElement.captureStream(30)` + `MediaRecorder` with VP9 codec (falls back to plain `video/webm`); pixel-dissolve uses Fisher-Yates shuffle over 8×8px blocks revealed in per-frame batches at 30fps
- Fixed: `#modal-grid` must be placed before `<script src="script.js">` in the HTML so `getElementById` resolves correctly at IIFE startup
- Webcam: `navigator.mediaDevices.getUserMedia({video:true})` feeds a `<video>` element; Capture draws a frame to an off-screen `<canvas>`; Use Photo calls `canvas.toBlob()` and follows the identical clipboard-paste loading path (`currentFiles`, `loadImageFromFile`, `drawPreview`, `updateImageNavDisplay`); stream tracks stopped on ✕, outside click, and Escape key

---

## [1.2.4] - 2026-02-25

### Added
- **New sketch styles (+6):** Expanded from 20+ to 26+ total rendering styles
  - **Blind contour:** Random expressive strokes without edge adherence, simulates drawing without looking
  - **Cartoon style:** Bold outlines with simplified tonal areas for comic book appearance
  - Enhanced **Hatching:** Vertical parallel lines for precise shading control
  - Enhanced **Cross-hatching:** Perpendicular angled lines (0° and 45°) for expressive shading
  - Enhanced **Tonal shading (Tonal pencil):** Smooth blended tonal rendering with Gaussian blur softening
  - **Gesture sketching (enhanced):** Quick expressive marks with edge emphasis and flowing lines

- **OpenCV server support:** All new styles now available in server-based rendering (18+ total server styles)
  - Blind contour, Cartoon, Hatching, Cross-hatching, Gesture, and Tonal shading now work via Flask API
  - Canvas-only styles remain: Line art, Cross-contour, Scribble, Photorealism/Retro pen ink, Graphite portrait, Oil painting, Watercolor

- **Style menu filtering:** Dynamic menu now shows only appropriate styles based on rendering engine
  - Canvas mode: Full 26+ styles available
  - OpenCV mode: 18+ server-supported styles (canvas-only styles hidden)
  - Automatic fallback: If canvas-only style selected during OpenCV mode switch, defaults to Stippling

- **Line art refinement:** Removed all shading overlays from Line art—now pure black lines on white for clean vectorial output

### Changed
- Updated style categorization in HTML menu
  - Blind contour added to "Clean line styles" group
  - Cartoon style added to "Stylized / design-heavy sketch styles" group
  
- Improved hatching algorithms with configurable line density based on stroke parameter
  - Higher stroke values → denser, more detailed hatching patterns
  - Better edge-aware line placement

- Enhanced cross-hatching with proper angle rotation and edge sensitivity

- Refined tonal shading with gaussian blur post-processing for smoother transitions

### Fixed
- Stroke slider now correctly influences all hatching-based styles (hatching, cross-hatching)
- Menu menu now properly reflects available styles when switching between canvas and OpenCV modes

### Documentation
- Updated README with new version number and style count (26+)
- Clarified canvas-only vs. server-supported style distinction
- Added CHANGELOG.md for version tracking

### Technical Details
- Canvas implementations: `renderBlindContour()`, `renderCartoon()` in script.js
- OpenCV implementations: `render_blind_contour()`, `render_cartoon()`, `render_hatching()`, `render_crosshatching()`, `render_gesture()`, `render_tonal_shading()` in server_advanced.py
- All new OpenCV functions integrated into style-transfer pipeline with proper edge detection and intensity scaling

---

## [1.2.3] - 2026-02-24

### Added
- Visual enhancements to Retro pen & ink, Oil painting, and Watercolor styles
  - Retro pen & ink: Professional cross-hatch shading with geometric patterns
  - Oil painting: Thick expressive brush strokes with highlight blending
  - Watercolor: Soft diffusion effects with organic color bleeding and warm tones

### Changed
- Improved stroke slider responsiveness across canvas rendering styles
- Fine-tuned edge detection thresholds for better style distinction

---

## [1.2.2] - 2026-02-18

### Added
- Stroke slider implementation for 5 canvas-only styles
  - renderCrossContour, renderLineArt, renderPhotorealism, renderOilPainting, renderWatercolor
  - Stroke parameter now affects line thickness, pattern density, and brush size

### Fixed
- Fixed cleanup logic for delete image function
  - Browser no longer freezes when deleting last thumbnail
  - Notification prompts user to use Reset button for clean slate

---

## [1.2.1] - 2026-02-10

### Fixed
- Mobile image panel sizing optimized
  - Frame width reduced to 60vw on tablets/mobile with 1:1 aspect ratio
  - Proper side margins for scroll area without triggering pan
  - Prevents white space on mobile layouts

---

## [1.2.0] - 2026-01-15

### Added
- Initial Sketchify release
- 20+ sketch rendering styles
- Real-time preview with canvas rendering
- OpenCV server integration support
- Multi-image batch processing
- Preset management with localStorage
- Export formats: PNG, JPG, ZIP
- Undo/Redo history (50 items)
- WebGL acceleration option
- Responsive mobile layout
- Medium and Brush effect controls
- Intensity and Stroke sliders
- Resolution and aspect ratio options

### Features
- Client-side privacy (default)
- Optional server-based processing
- Optional external ML service integration
- Professional purple-cyan UI design
- Keyboard shortcuts support
- Smooth animations and transitions
