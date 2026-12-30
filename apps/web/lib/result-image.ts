import { USE_NAMES, qualityInput, starsFor } from './quality.ts';
import { smoothCurve } from './chart.ts';
import type { LatencyResult, Results, SpeedResult } from './engine/types.ts';
import { formatMs, formatPercent, formatSpeed } from './format.ts';
import { IS_LOCAL_SERVER, SITE_NAME } from './site.ts';

/** The usual shape for a shared picture, drawn at twice the size so it stays sharp. */
const WIDTH = 1200;
const HEIGHT = 630;
const SCALE = 2;
const MARGIN = 60;

const INK = '#f5f5f5';
const MUTED = '#a1a1a1';
const DOWN = '#f6821f';
const UP = '#d8b4fe';

/** Draws a finished test as a PNG. It holds no IP address, provider or position. */
export async function resultImage(results: Results, measuredAt: Date): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH * SCALE;
  canvas.height = HEIGHT * SCALE;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('this browser cannot draw pictures');
  c.scale(SCALE, SCALE);
  c.fillStyle = '#0f0f0f';
  c.fillRect(0, 0, WIDTH, HEIGHT);

  const text = (value: string, x: number, y: number, size: number, color = INK, weight = 'normal') => {
    c.font = `${weight} ${size}px Arial, Helvetica, sans-serif`;
    c.fillStyle = color;
    c.fillText(value, x, y);
    return x + c.measureText(value).width;
  };

  drawLogo(c, MARGIN, 38);
  text(`${SITE_NAME} Speed Test`, MARGIN + 46, 65, 26, INK, 'bold');
  c.textAlign = 'right';
  text(measuredAt.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }), WIDTH - MARGIN, 64, 20, MUTED);
  c.textAlign = 'left';

  const speed = (label: string, result: SpeedResult | undefined, color: string, x: number) => {
    text(label, x, 134, 22, INK, 'bold');
    if (!result) return void text('Not measured', x, 200, 32, MUTED);
    const { value, unit } = formatSpeed(result.mbps);
    text(unit, text(value, x, 206, 76, INK, 'bold') + 12, 206, 30);
    drawChart(c, result.series, color, x, 236, 520, 150);
  };
  speed('Download', results.download, DOWN, MARGIN);
  speed('Upload', results.upload, UP, MARGIN + 560);

  const column = (i: number) => MARGIN + i * 184;
  const latency = (i: number, label: string, pick: keyof Pick<LatencyResult, 'pingMs' | 'jitterMs'>) => {
    const x = column(i);
    text(label, x, 450, 20, INK, 'bold');
    const value = results.ping?.[pick];
    if (value === undefined) text('Not measured', x, 490, 22, MUTED);
    else text(' ms', text(formatMs(value), x, 494, 36, INK, 'bold'), 494, 20);
    let next = x;
    for (const [arrow, color, loaded] of [
      ['↓ ', DOWN, results.downloadLatency],
      ['↑ ', UP, results.uploadLatency],
    ] as const) {
      if (loaded) next = text(`${formatMs(loaded[pick])} ms`, text(arrow, next, 526, 17, color, 'bold'), 526, 17, MUTED) + 12;
    }
  };
  latency(0, 'Latency', 'pingMs');
  latency(1, 'Jitter', 'jitterMs');

  const { loss } = qualityInput(results);
  text('Packet Loss', column(2), 450, 20, INK, 'bold');
  if (loss === undefined) text('Unavailable', column(2), 490, 22, MUTED);
  else text(' %', text(formatPercent(loss), column(2), 494, 36, INK, 'bold'), 494, 20);

  (['streaming', 'gaming', 'videoCalls'] as const).forEach((use, i) => {
    const x = column(3 + i);
    text(USE_NAMES[use], x, 450, 20, INK, 'bold');
    const stars = starsFor(use, results);
    if (!stars) return void text('No score', x, 490, 22, MUTED);
    for (let n = 0; n < 5; n++) drawStar(c, x + 13 + n * 29, 481, 13, n < stars ? DOWN : '#3a3a3a');
  });

  if (IS_LOCAL_SERVER) text('Measured against a test server on the same computer, not over the internet.', MARGIN, 588, 17, MUTED);

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('the picture could not be made'))), 'image/png'),
  );
}

function drawLogo(c: CanvasRenderingContext2D, x: number, y: number) {
  c.save();
  c.translate(x, y);
  c.scale(1.7, 1.7);
  c.translate(-5, -5);
  c.strokeStyle = DOWN;
  c.fillStyle = DOWN;
  c.lineWidth = 2.6;
  c.lineCap = 'round';
  c.stroke(new Path2D('M9 23a10 10 0 0 1 14-14'));
  c.stroke(new Path2D('M14.5 23a5 5 0 0 1 8.5-8.5'));
  c.fill(new Path2D('M19.4 22a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0'));
  c.restore();
}

function drawChart(c: CanvasRenderingContext2D, series: SpeedResult['series'], color: string, x: number, y: number, w: number, h: number) {
  c.fillStyle = '#333333';
  c.fillRect(x, y + h, w, 1);
  if (series.length < 2) return;
  const start = series[0]!.t;
  const span = series.at(-1)!.t - start;
  const top = Math.max(...series.map((r) => r.mbps)) || 1;
  const line = smoothCurve(
    series.map((r) => ({ x: x + ((r.t - start) / span) * w, y: y + h - (r.mbps / top) * h })),
    260,
  )
    .map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`)
    .join('');
  const fade = c.createLinearGradient(0, y, 0, y + h);
  fade.addColorStop(0, `${color}a6`);
  fade.addColorStop(1, `${color}00`);
  c.fillStyle = fade;
  c.fill(new Path2D(`${line}L${x + w} ${y + h}L${x} ${y + h}Z`));
  c.strokeStyle = color;
  c.lineWidth = 2.5;
  c.lineJoin = 'round';
  c.stroke(new Path2D(line));
}

function drawStar(c: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? radius * 0.45 : radius;
    const angle = (i * Math.PI) / 5;
    c.lineTo(x + r * Math.sin(angle), y - r * Math.cos(angle));
  }
  c.closePath();
  c.fillStyle = color;
  c.fill();
}
