import type { RenderParams } from '../types';

export function renderBlindContour({ ctx, w, h, edges, intensity, stroke, rand }: RenderParams): void {
  // Blind contour: continuous strokes that follow image edges with organic drift,
  // simulating drawing while watching the subject, not the paper.

  // White background
  const bg = ctx.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    bg.data[i*4] = bg.data[i*4+1] = bg.data[i*4+2] = 255; bg.data[i*4+3] = 255;
  }
  ctx.putImageData(bg, 0, 0);

  ctx.globalCompositeOperation = 'multiply';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const stepLen = Math.max(1.5, (w + h) / 600);

  const numStrokes = 3 + Math.round(intensity * 0.3);           // 3 – 6
  const totalSteps = Math.floor((w + h) * (5 + intensity * 0.8 + stroke * 0.3));
  const stepsPerStroke = Math.floor(totalSteps / numStrokes);

  const baseWidth = 0.55 + stroke * 0.18;

  // Reduced drift so edge steering dominates — still organic, not robotic
  const driftRange = (0.08 + (10 - intensity) * 0.018) * Math.PI; // ±14° – ±43°

  function edgeAt(x: number, y: number): number {
    const xi = x | 0, yi = y | 0;
    if (xi < 0 || xi >= w || yi < 0 || yi >= h) return 0;
    return edges[yi * w + xi];
  }

  // Distribute starts across a grid so every region of the canvas is covered
  const cols = Math.ceil(Math.sqrt(numStrokes * (w / h)));
  const rows = Math.ceil(numStrokes / cols);

  for (let s = 0; s < numStrokes; s++) {
    // Grid cell for this stroke
    const col = s % cols;
    const row = Math.floor(s / cols);
    const cellW = w / cols, cellH = h / rows;
    const x0 = col * cellW, y0 = row * cellH;

    // Find strongest edge within this grid cell (60 random samples)
    let bx = x0 + rand() * cellW, by = y0 + rand() * cellH, be = 0;
    for (let a = 0; a < 60; a++) {
      const px = x0 + rand() * cellW;
      const py = y0 + rand() * cellH;
      const e = edgeAt(px, py);
      if (e > be) { be = e; bx = px; by = py; }
    }

    let x = bx, y = by;
    let angle = rand() * Math.PI * 2;
    const pts: number[][] = [[x, y]];

    for (let step = 0; step < stepsPerStroke; step++) {
      // Wide fan with multi-distance lookahead for strong edge awareness
      const fanCount = 16;
      const fanSpread = Math.PI * 0.7;                           // ±63°
      let bestScore = -1, bestAngle = angle;

      for (let f = 0; f < fanCount; f++) {
        const testAngle = angle - fanSpread / 2 + (f / (fanCount - 1)) * fanSpread;

        // Sample edges at 3 distances — detects edges before reaching them
        let eSum = 0;
        for (let d = 2; d <= 6; d += 2) {
          const lx = x + Math.cos(testAngle) * stepLen * d;
          const ly = y + Math.sin(testAngle) * stepLen * d;
          eSum += edgeAt(lx, ly) / d;                           // nearer = stronger
        }

        const deviation = Math.abs(testAngle - angle);
        const momentum = Math.max(0, 1 - deviation / (fanSpread / 2));
        const score = eSum * 1.5 + momentum * 20;
        if (score > bestScore) { bestScore = score; bestAngle = testAngle; }
      }

      angle = bestAngle + (rand() - 0.5) * driftRange;

      x += Math.cos(angle) * stepLen;
      y += Math.sin(angle) * stepLen;

      // Soft boundary: reflect off canvas edges so the stroke stays visible
      if (x < 0)   { x = -x;           angle = Math.PI - angle; }
      if (x > w-1) { x = 2*(w-1) - x;  angle = Math.PI - angle; }
      if (y < 0)   { y = -y;            angle = -angle; }
      if (y > h-1) { y = 2*(h-1) - y;  angle = -angle; }

      pts.push([x, y]);
    }

    // Render as a smooth quadratic-bezier path (midpoint method)
    ctx.beginPath();
    ctx.lineWidth = baseWidth + rand() * 0.25;
    ctx.strokeStyle = `rgba(18,12,8,${(0.60 + stroke * 0.04).toFixed(2)})`;
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i+1][0]) / 2;
      const my = (pts[i][1] + pts[i+1][1]) / 2;
      ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
    }
    ctx.stroke();
  }

  ctx.globalCompositeOperation = 'source-over';
}
