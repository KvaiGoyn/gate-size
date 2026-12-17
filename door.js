'use strict';

// Геометрия проёма общая для открытого и закрытого вида.
function panels({ left, y, w, h, opening, profile, material, color }) {
  const count = Math.max(2, Math.round(opening.height / 480));
  const sh = h / count;
  const cols = Math.max(1, Math.round(opening.width / 780));
  const sw = w / cols;
  const channel = (at) => `<path d="M0 ${at}h${w}" stroke="#000" opacity=".42" stroke-width="1.6"/>
    <path d="M0 ${at + 1.5}h${w}" stroke="white" opacity=".28"/>`;
  let surface = '';
  for (let i = 0; i < count; i++) {
    const top = sh * i;
    surface += `<rect y="${top}" width="${w}" height="${sh}" fill="url(#sheen)"/>`;
    if (i > 0) surface += channel(top);
    if (profile === 'rib') for (let j = 1; j < 4; j++) surface += channel(top + (sh * j) / 4);
    if (profile === 'panel')
      for (let j = 0; j < cols; j++) {
        surface += `<g transform="translate(${j * sw} ${top})">
        <rect x="7" y="6" rx="3" width="${sw - 14}" height="${sh - 12}" stroke="black" stroke-opacity=".38" fill="url(#lip)"/>
        <rect x="12" y="11" rx="2" width="${sw - 24}" height="${sh - 22}" fill="${color}" stroke="#ffffff55"/>
        <rect x="12" y="11" rx="2" width="${sw - 24}" height="${sh - 22}" fill="url(#sheen)"/></g>`;
      }
  }
  return `<defs>
    <linearGradient id="sheen" x2="0" y2="1">
      <stop stop-color="white" stop-opacity=".23"/><stop offset=".08" stop-color="white" stop-opacity=".09"/>
      <stop offset=".65" stop-opacity="0"/><stop offset=".96" stop-opacity=".14"/>
      <stop offset="1" stop-opacity=".4"/></linearGradient>
    <linearGradient id="lip" x2="0" y2="1">
      <stop stop-opacity=".44"/><stop offset="1" stop-color="white" stop-opacity=".35"/></linearGradient>
    <linearGradient id="reflection" x2="1" y2=".2">
      <stop stop-opacity=".55"/><stop offset=".06" stop-opacity=".04"/>
      <stop offset=".32" stop-color="white" stop-opacity="${material === 'alu' ? 0.34 : 0.12}"/>
      <stop offset=".72" stop-opacity="0"/><stop offset="1" stop-opacity=".23"/></linearGradient>
    <pattern id="metal" width="4" height="3" patternUnits="userSpaceOnUse">
      <path d="M0 1h4" stroke="white" stroke-opacity=".12" stroke-width=".7"/></pattern>
    </defs>
    <g transform="translate(${left} ${y})">
    <rect width="${w}" height="${h}" fill="${color}"/>${surface}
    <rect width="${w}" height="${h}" fill="url(#reflection)"/>
    ${material === 'alu' ? `<rect width="${w}" height="${h}" fill="url(#metal)"/>` : ''}
    <path d="M2 ${h}V2H${w - 2}V${h}Z" fill="none" stroke="#151b22" stroke-width="${material === 'insulated' ? 6 : 3}"/>
    <path d="M0 0H${w}V${h}H0Z" fill="none" stroke="#d3e2ef"/>
    <g transform="translate(${w / 2} ${h - sh / 2})"><rect x="-16" y="-4" width="32" height="8" rx="3" fill="#171c22" stroke="#cbd1d9"/>
    <path d="M-12 0h24" stroke="#697079" stroke-width="2"/></g></g>`;
}
