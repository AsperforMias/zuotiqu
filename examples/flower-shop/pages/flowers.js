// 花束图：全部用几何形状画出来，没有用任何图片
(g => {
  const mix = (hex, to, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), a = p(hex), b = p(to); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const ring = (n, r, rx, ry, fill, off = 0) => Array.from({ length: n }, (_, i) => `<ellipse cx="0" cy="${-r}" rx="${rx}" ry="${ry}" fill="${fill}" transform="rotate(${off + i * 360 / n})"/>`).join('');
  const HEAD = {
    daisy: () => ring(12, 9, 2.8, 7.5, '#dfe5e8', 15) + ring(12, 8.5, 2.5, 7, '#fff') + '<circle r="4.600" fill="#e8b530"/><circle r="2.600" fill="#c98f17"/>',
    sun: c => ring(16, 12, 3, 8, mix(c, '#7a4a00', .18), 11) + ring(16, 11.5, 3, 8, mix(c, '#ffd23f', .55)) + '<circle r="7.500" fill="#5b3a1c"/><circle r="4.500" fill="#7a5128"/>',
    rose: c => ring(5, 6, 9, 8.5, mix(c, '#000000', .16)) + ring(5, 4, 7.5, 7, c, 36) + ring(4, 2.4, 5, 4.800, mix(c, '#ffffff', .16), 10) + ring(3, 1.2, 2.800, 2.700, mix(c, '#000000', .2), 40),
    peony: c => ring(9, 9, 6, 7.5, mix(c, '#ffffff', .34)) + ring(8, 6.5, 5.500, 6, mix(c, '#ffffff', .12), 20) + ring(6, 3.8, 4.200, 4.500, c, 8) + ring(4, 1.500, 2.500, 2.700, mix(c, '#7a1030', .2), 30),
    tulip: c => `<path d="M-8-7C-9 6-5 11 0 11S9 6 8-7C5-4 4-3 3-1 2-6 1-9 0-12-1-9-2-6-3-1-4-3-5-4-8-7Z" fill="${c}"/><path d="M-3-1C-4 5-2 9 0 11 2 9 4 5 3-1 2-6 1-9 0-12-1-9-2-6-3-1Z" fill="${mix(c, '#ffffff', .24)}"/>`,
    hydra: c => [[0, 0], [7, -5], [-7, -5], [0, -9], [9, 4], [-9, 4], [4, 8], [-4, 8]].map(([x, y], i) => `<g transform="translate(${x} ${y}) rotate(${i * 23})">${ring(4, 3, 2.700, 3.200, mix(c, '#ffffff', .1 + i % 3 * .16))}<circle r="1.100" fill="#fff"/></g>`).join(''),
  };
  const SPOT = [[60, 26, 1.08], [40, 36, 1], [80, 36, 1], [51, 50, 1.05], [71, 51, 1.02], [32, 53, .86], [88, 53, .86]];
  g.bouquet = (kind, color, name) => {
    const leaf = (x, y, r) => `<path d="M0 0C6-7 6-17 0-25-6-17-6-7 0 0Z" fill="#6f9a7e" transform="translate(${x} ${y}) rotate(${r})"/><path d="M0 0V-20" stroke="#567f65" stroke-width=".8" transform="translate(${x} ${y}) rotate(${r})"/>`;
    return `<svg viewBox="0 0 120 120" role="img" aria-label="${name}">${leaf(34, 46, -48)}${leaf(86, 46, 48)}${leaf(48, 28, -20)}${leaf(73, 28, 22)}${leaf(26, 62, -74)}${leaf(94, 62, 74)}
      <path d="M26 58 60 112 94 58C82 68 38 68 26 58Z" fill="${mix(color, '#ffffff', .72)}"/>${SPOT.map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})">${HEAD[kind](color)}</g>`).join('')}
      <path d="M22 60C34 74 50 78 60 92 70 78 86 74 98 60L70 113H50Z" fill="${mix(color, '#ffffff', .82)}"/><path d="M60 92 50 113H70Z" fill="${mix(color, '#ffffff', .6)}"/><path d="M49 95C54 99 66 99 71 95L70 101C64 104 56 104 50 101Z" fill="${color}"/></svg>`;
  };
})(globalThis);
