// Medium effects — applies pencil, ink, marker, pen, pastel, crayon,
// and colored pencil character to the canvas.

import { dilateMask } from './edge';

/**
 * Apply medium-specific visual character to the rendered sketch.
 * Each medium modifies pixel data in a distinct way: warm/cool tinting,
 * dilation for line thickening, grain, etc.
 */
export function applyMediumEffect(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  medium: string,
  originalColors?: Uint8ClampedArray
): void {
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const n = w * h;
  // BG_THR: pixels >= this are treated as paper background (pure/near-white).
  // Uniform toneDelta on ALL pixels was the old bug -- it turned white->gray.
  // Each medium now touches marks (< BG_THR) and background (>= BG_THR) separately.
  const BG = 242;

  switch (medium) {
    case 'pencil': {
      // Warm graphite on paper: marks lifted (graphite floor ~18), warm tint, mid-tone grain.
      for (let i = 0; i < n; i++) {
        const v = d[i * 4];
        if (v < BG) {
          const lifted = Math.max(18, Math.round(v + (BG - v) * 0.05));
          d[i * 4] = Math.min(255, lifted + 3); // R: warm graphite
          d[i * 4 + 1] = lifted;
          d[i * 4 + 2] = Math.max(0, lifted - 3); // B: suppress
        }
        // Background (>= BG): untouched -- clean white paper
      }
      // Grain only in mid-tones; skip pure background and black cores
      for (let i = 0; i < n; i++) {
        const v = d[i * 4];
        if (v > 28 && v < 218) {
          const g = (Math.random() - 0.5) * 14;
          d[i * 4] = Math.max(0, Math.min(255, d[i * 4] + g));
          d[i * 4 + 1] = Math.max(0, Math.min(255, d[i * 4 + 1] + g));
          d[i * 4 + 2] = Math.max(0, Math.min(255, d[i * 4 + 2] + g));
        }
      }
      break;
    }

    case 'ink': {
      // India ink: 3 dilations (heavy wet bleed), dark crush, blue-black tint.
      dilateMask(d, w, h, 3);
      for (let i = 0; i < n; i++) {
        const v = d[i * 4];
        if (v < BG) {
          // Strong darkening but preserves tonal separation for tonal styles
          const crushed = v < 180 ? Math.max(0, Math.round(v * 0.4 - 8))
                                  : Math.max(0, Math.round(v * 0.55 - 20));
          d[i * 4] = Math.max(0, crushed - 8);     // R: cold
          d[i * 4 + 1] = Math.max(0, crushed - 3);
          d[i * 4 + 2] = Math.min(255, crushed + 15); // B: strong blue-black
        }
      }
      break;
    }

    case 'marker': {
      // Broad felt-tip marker: 1 dilation (blunt), semi-transparent warm, strong streaky banding.
      dilateMask(d, w, h, 1);
      for (let i = 0; i < n; i++) {
        const v = d[i * 4];
        if (v >= BG) {
          d[i * 4] = 255;
          d[i * 4 + 1] = 248;
          d[i * 4 + 2] = 235; // warm paper bleed (more yellow than ink)
        } else {
          // Marker is semi-transparent — doesn't go fully black, keeps some mid-tone
          const bold = Math.max(25, Math.round(v * 0.75));
          d[i * 4] = Math.min(255, bold + 18); // R: strong warm brown
          d[i * 4 + 1] = Math.min(255, bold + 6);
          d[i * 4 + 2] = Math.max(0, bold - 20); // B: suppress hard → sepia-warm
        }
      }
      // Strong horizontal streak texture — felt-tip banding
      for (let y = 0; y < h; y++) {
        const streak = Math.sin(y * 0.7) * 10 + Math.sin(y * 2.3) * 4;
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          const v = d[i * 4];
          if (v > 20 && v < 230) {
            const s = streak + (Math.random() - 0.5) * 6;
            d[i * 4] = Math.max(0, Math.min(255, d[i * 4] + s));
            d[i * 4 + 1] = Math.max(0, Math.min(255, d[i * 4 + 1] + s));
            d[i * 4 + 2] = Math.max(0, Math.min(255, d[i * 4 + 2] + s));
          }
        }
      }
      break;
    }

    case 'pen': {
      // Technical pen / ballpoint: NO dilation, high-contrast, neutral-cool, no grain.
      // Pen lines are thin, uniform, and dark — preserves some tonal structure
      for (let i = 0; i < n; i++) {
        const v = d[i * 4];
        if (v < BG) {
          const crisp = v < 160
            ? Math.max(0, Math.round(v * 0.35))     // darks → very dark
            : Math.max(0, Math.round(v * 0.65 - 30)); // lights → dark
          d[i * 4] = crisp;
          d[i * 4 + 1] = crisp;
          d[i * 4 + 2] = Math.min(255, crisp + 5); // subtle cool blue
        }
      }
      break;
    }

    case 'pastel': {
      // Chalk pastel: smeared edges, chalky lifted colors, heavy coarse grain.
      // Distinctly softer (blur) and less waxy/saturated than others.
      const src = new Uint8ClampedArray(d);
      for (let y = 2; y < h - 2; y++) {
        for (let x = 2; x < w - 2; x++) {
          const i = y * w + x;
          // Soften all marks
          if (src[i * 4] < 240) {
            let sum = 0;
            for(let dy=-1; dy<=1; dy++) for(let dx=-1; dx<=1; dx++) sum += src[(i + dy*w + dx)*4];
            const avg = sum / 9;
            d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = Math.round(src[i * 4] * 0.3 + avg * 0.7);
          }
        }
      }
      for (let i = 0; i < n; i++) {
        const gray = d[i * 4];
        if (gray >= BG) {
          d[i * 4] = 255; d[i * 4 + 1] = 250; d[i * 4 + 2] = 240;
        } else if (originalColors) {
          // Pastel: desaturated "chalky" look, heavy paper base tint
          const oR = originalColors[i * 3];
          const oG = originalColors[i * 3 + 1];
          const oB = originalColors[i * 3 + 2];
          const oLum = oR * 0.299 + oG * 0.587 + oB * 0.114;
          const t = Math.max(gray, 20) / 255;
          d[i * 4]     = Math.round(oR * 0.7 + 255 * 0.3 * t);
          d[i * 4 + 1] = Math.round(oG * 0.7 + 250 * 0.3 * t);
          d[i * 4 + 2] = Math.round(oB * 0.7 + 240 * 0.3 * t);
        }
        // Heavy, coarse grain
        if (d[i*4] < 240) {
           const g = (Math.random() - 0.5) * 30;
           d[i*4] = Math.max(0, Math.min(255, d[i*4] + g));
           d[i*4+1] = Math.max(0, Math.min(255, d[i*4+1] + g));
           d[i*4+2] = Math.max(0, Math.min(255, d[i*4+2] + g));
        }
      }
      break;
    }

    case 'crayon': {
      // Wax crayon: waxy saturation boost, clear "waxy" texture, vivid colors.
      for (let i = 0; i < n; i++) {
        const gray = d[i * 4];
        if (gray >= BG) {
          d[i * 4] = 255; d[i * 4 + 1] = 253; d[i * 4 + 2] = 245;
        } else if (originalColors) {
          // Strong saturation boost
          const oR = originalColors[i * 3];
          const oG = originalColors[i * 3 + 1];
          const oB = originalColors[i * 3 + 2];
          d[i * 4]     = Math.max(0, Math.min(255, oR + (oR - 128) * 0.8));
          d[i * 4 + 1] = Math.max(0, Math.min(255, oG + (oG - 128) * 0.8));
          d[i * 4 + 2] = Math.max(0, Math.min(255, oB + (oB - 128) * 0.8));
        }
        // Waxy skip grain
        if (Math.random() < 0.1) {
          const skip = 15;
          d[i * 4] = Math.min(255, d[i * 4] + skip);
          d[i * 4 + 1] = Math.min(255, d[i * 4 + 1] + skip);
          d[i * 4 + 2] = Math.min(255, d[i * 4 + 2] + skip);
        }
      }
      break;
    }

    case 'coloredpencil': {
      // Colored pencil: precise, layered, diagonal hatching, subtle color.
      for (let i = 0; i < n; i++) {
        const gray = d[i * 4];
        if (gray >= BG) {
          d[i * 4] = 255; d[i * 4 + 1] = 254; d[i * 4 + 2] = 250;
        } else if (originalColors) {
          // Modulated original color, lower saturation than crayon/pastel
          const oR = originalColors[i * 3];
          const oG = originalColors[i * 3 + 1];
          const oB = originalColors[i * 3 + 2];
          d[i * 4]     = Math.round(oR * 0.9 + 25 * (gray/255));
          d[i * 4 + 1] = Math.round(oG * 0.9 + 25 * (gray/255));
          d[i * 4 + 2] = Math.round(oB * 0.9 + 25 * (gray/255));
        }
      }
      // Diagonal hatch
      for (let y = 0; y < h; y += 2) {
        for (let x = 0; x < w; x += 2) {
          const i = y * w + x;
          if (d[i * 4] < 230) {
            const stripe = Math.sin((x + y) * 0.5) > 0 ? 15 : 0;
            d[i * 4] += stripe; d[i * 4 + 1] += stripe; d[i * 4 + 2] += stripe;
          }
        }
      }
      break;
    }
  }

  ctx.putImageData(imgData, 0, 0);
}
