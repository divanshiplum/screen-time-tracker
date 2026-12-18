// Tiny dependency-free SVG charts. Manifest V3 forbids remote code, so this
// keeps the extension self-contained instead of bundling a chart library.

import { formatDuration } from './utils.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function el(name, attrs = {}) {
  const node = document.createElementNS(SVG_NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

let tip;
function tooltip() {
  if (!tip) {
    tip = document.createElement('div');
    tip.className = 'chart-tip';
    tip.setAttribute('role', 'tooltip');
    document.body.appendChild(tip);
  }
  return tip;
}

function bindTip(target, html) {
  const show = (e) => {
    const t = tooltip();
    t.innerHTML = html;
    t.classList.add('show');
    const pad = 12;
    const { innerWidth: w } = window;
    const rect = t.getBoundingClientRect();
    let x = e.clientX + pad;
    if (x + rect.width > w - 4) x = e.clientX - rect.width - pad;
    t.style.left = `${Math.max(4, x)}px`;
    t.style.top = `${Math.max(4, e.clientY - rect.height - pad)}px`;
  };
  target.addEventListener('mousemove', show);
  target.addEventListener('mouseleave', () => tooltip().classList.remove('show'));
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

/**
 * Donut chart. segments: [{ label, value, color }].
 * The center shows `centerLabel` / `centerValue`.
 */
export function donut(container, segments, { size = 148, thickness = 18, centerLabel = '', centerValue = '' } = {}) {
  container.replaceChildren();
  const r = (size - thickness) / 2;
  const c = size / 2;
  const circumference = 2 * Math.PI * r;
  const total = segments.reduce((a, s) => a + s.value, 0);

  const svg = el('svg', { viewBox: `0 0 ${size} ${size}`, width: size, height: size, role: 'img' });
  svg.setAttribute('aria-label', segments.map((s) => `${s.label} ${formatDuration(s.value)}`).join(', ') || 'No data');

  svg.appendChild(el('circle', { cx: c, cy: c, r, fill: 'none', stroke: 'var(--surface-2)', 'stroke-width': thickness }));

  if (total > 0) {
    const visible = segments.filter((s) => s.value > 0);
    // 2px gap between segments, in arc length.
    const gap = visible.length > 1 ? 2 : 0;
    let offset = 0;
    for (const s of visible) {
      const len = (s.value / total) * circumference;
      const drawn = Math.max(len - gap, 0.5);
      const arc = el('circle', {
        cx: c, cy: c, r,
        fill: 'none',
        stroke: s.color,
        'stroke-width': thickness,
        'stroke-dasharray': `${drawn} ${circumference - drawn}`,
        'stroke-dashoffset': -offset,
        transform: `rotate(-90 ${c} ${c})`,
        class: 'donut-seg',
      });
      const pct = Math.round((s.value / total) * 100);
      bindTip(arc, `<strong>${escapeHtml(s.label)}</strong> · ${formatDuration(s.value)} (${pct}%)`);
      svg.appendChild(arc);
      offset += len;
    }
  }

  const label = el('text', { x: c, y: c - 6, 'text-anchor': 'middle', class: 'donut-label' });
  label.textContent = centerLabel;
  const value = el('text', { x: c, y: c + 16, 'text-anchor': 'middle', class: 'donut-value' });
  value.textContent = centerValue;
  svg.append(label, value);
  container.appendChild(svg);
}

/**
 * Stacked vertical bar chart.
 * bars: [{ label, sublabel, segments: [{ key, label, value, color }], highlight }]
 */
export function stackedBars(container, bars, { height = 150, showValues = true } = {}) {
  container.replaceChildren();
  const width = container.clientWidth || 320;
  const top = showValues ? 18 : 6;
  const bottom = 22;
  const plotH = height - top - bottom;
  const max = Math.max(1, ...bars.map((b) => b.segments.reduce((a, s) => a + s.value, 0)));
  const padX = 18; // room for the first and last labels
  const slot = (width - padX * 2) / bars.length;
  const barW = Math.min(28, slot * 0.56);

  const svg = el('svg', { viewBox: `0 0 ${width} ${height}`, width, height, role: 'img' });
  svg.setAttribute('aria-label', bars.map((b) => `${b.label}: ${formatDuration(b.segments.reduce((a, s) => a + s.value, 0))}`).join(', '));

  // Baseline.
  svg.appendChild(el('line', { x1: 0, x2: width, y1: top + plotH + 0.5, y2: top + plotH + 0.5, stroke: 'var(--border)' }));

  bars.forEach((bar, i) => {
    const total = bar.segments.reduce((a, s) => a + s.value, 0);
    const x = padX + i * slot + (slot - barW) / 2;
    const g = el('g', { class: 'bar' });

    // Bigger invisible hit target than the bar itself.
    const hit = el('rect', { x: padX + i * slot, y: 0, width: slot, height: top + plotH, fill: 'transparent' });
    g.appendChild(hit);

    let y = top + plotH;
    const visible = bar.segments.filter((s) => s.value > 0);
    const barH = (total / max) * plotH;
    if (barH > 0) {
      // Clip so only the top end of the stack is rounded (4px), anchored to the baseline.
      const clipId = `clip-${container.id || 'c'}-${i}`;
      const clip = el('clipPath', { id: clipId });
      clip.appendChild(el('rect', { x, y: top + plotH - barH, width: barW, height: barH + 4, rx: 4 }));
      svg.appendChild(clip);
      const stack = el('g', { 'clip-path': `url(#${clipId})` });
      visible.forEach((s, j) => {
        const h = (s.value / max) * plotH;
        y -= h;
        const gapPx = j < visible.length - 1 ? 2 : 0; // 2px surface gap between segments
        stack.appendChild(el('rect', { x, y: y + gapPx, width: barW, height: Math.max(h - gapPx, 0.5), fill: s.color }));
      });
      g.appendChild(stack);
    }

    if (showValues && total > 0 && bar.highlight) {
      const v = el('text', { x: x + barW / 2, y: top + plotH - barH - 6, 'text-anchor': 'middle', class: 'bar-value' });
      v.textContent = formatDuration(total, { short: true });
      g.appendChild(v);
    }

    const lbl = el('text', { x: x + barW / 2, y: height - 6, 'text-anchor': 'middle', class: bar.highlight ? 'bar-label is-current' : 'bar-label' });
    lbl.textContent = bar.label;
    g.appendChild(lbl);

    const lines = visible
      .slice()
      .reverse()
      .map((s) => `<div><span class="dot" style="background:${s.color}"></span> ${escapeHtml(s.label)}: ${formatDuration(s.value)}</div>`)
      .join('');
    bindTip(hit, `<strong>${escapeHtml(bar.sublabel || bar.label)}</strong> · ${formatDuration(total)}${lines ? `<div style="margin-top:4px;display:grid;gap:2px">${lines}</div>` : ''}`);
    svg.appendChild(g);
  });

  container.appendChild(svg);
}
