'use strict';

function sizeLabel(x, y, value, angle) {
  return `<g stroke="none" marker-start="none" marker-end="none" transform="translate(${x} ${y}) rotate(${angle})">
    <rect x="-49" y="-15" width="98" height="30" fill="var(--board)"/>
    <text text-anchor="middle" fill="#fff" y="6" font-weight="800" font-size="19">${value} мм</text></g>`;
}

function draw(opening, options) {
  // Вписываем проём в чертёж, оставляя место для размерных линий.
  const scale = Math.min(458 / opening.width, 274 / opening.height);
  const width = opening.width * scale;
  const height = opening.height * scale;
  const centerX = 313;
  const left = centerX - width / 2;
  const right = centerX + width / 2;
  const floor = 221 + height / 2;
  const topEdge = floor - height;
  const wall = 32;
  const arch = `M${left - wall} ${floor}V${topEdge - wall}H${right + wall}V${floor}H${right}V${topEdge}H${left}V${floor}Z`;
  document.getElementById('architecture').innerHTML = `
    <rect x="${left}" y="${topEdge}" width="${width}" height="${height}" fill="#0c294d"/>
    <path d="M${left} ${topEdge}l14 14v${height - 28}l-14 14ZM${right} ${topEdge}l-14 14v${height - 28}l14 14Z" fill="#98bfff30" stroke="#c3dfff"/>
    <path d="M${left} ${topEdge}h${width}l-14 14H${left + 14}Z" fill="#98bfff30" stroke="#c3dfff"/>
    <path d="M${left + 14} ${floor - 14}H${right - 14}l24 30H${left - 10}Z" fill="#b1d2ff18"/>
    <path d="${arch}" fill="#70b5ff20"/>
    <path d="${arch}" fill="url(#hatch)" stroke="#e2f1ff" stroke-width="1.5"/>
    <path d="M${left - 56} ${floor}H${right + 56}" stroke="#e2f1ff" stroke-width="1.5"/>
    <ellipse cx="${centerX}" cy="${floor + 3}" rx="${width * 0.6}" ry="12" fill="url(#shadow)"/>`;
  const labelX = right + 61;
  const labelY = topEdge - 57;
  document.getElementById('measurements').innerHTML = `
    <path d="M${left} ${topEdge - 33}V${labelY - 10}M${right} ${topEdge - 33}V${labelY - 10}M${right + 33} ${topEdge}H${labelX + 10}M${right + 33} ${floor}H${labelX + 10}" stroke="#dbeafa"/>
    <g stroke="#dbeafa" stroke-width="1.4" marker-start="url(#arrow)" marker-end="url(#arrow)">
     <g class="width-mark"><path d="M${left} ${labelY}H${right}"/>${sizeLabel(centerX, labelY, opening.width, 0)}</g>
     <g class="height-mark"><path d="M${labelX} ${topEdge}V${floor}"/>${sizeLabel(labelX, topEdge + height / 2, opening.height, -90)}</g>
    </g>`;
  document.getElementById('door').innerHTML = panels({ left, topEdge, width, height, opening, ...options });
  document.getElementById('scheme').setAttribute(
    'aria-label',
    `Проём ${opening.width} на ${opening.height} мм. ${materials[options.material].name}, ${profiles[options.profile].name}, ${colors[options.color] || options.color}.`,
  );
}

function panels({ left, topEdge, width, height, opening, profile, material, color }) {
  const sections = Math.max(2, Math.round(opening.height / 480));
  const sectionHeight = height / sections;
  const columns = Math.max(1, Math.round(opening.width / 780));
  const panelWidth = width / columns;
  const channel = (offset) => `<path d="M0 ${offset}h${width}" stroke="#000" opacity=".42" stroke-width="1.6"/>
    <path d="M0 ${offset + 1.5}h${width}" stroke="white" opacity=".28"/>`;
  let surface = '';
  for (let i = 0; i < sections; i++) {
    const top = sectionHeight * i;
    surface += `<rect y="${top}" width="${width}" height="${sectionHeight}" fill="url(#sheen)"/>`;
    if (i > 0) surface += channel(top);
    if (profile === 'rib') {
      for (let j = 1; j < 4; j++) surface += channel(top + (sectionHeight * j) / 4);
    }
    if (profile === 'panel') {
      for (let j = 0; j < columns; j++) {
        surface += `<g transform="translate(${j * panelWidth} ${top})">
        <rect x="7" y="6" rx="3" width="${panelWidth - 14}" height="${sectionHeight - 12}" stroke="black" stroke-opacity=".38" fill="url(#lip)"/>
        <rect x="12" y="11" rx="2" width="${panelWidth - 24}" height="${sectionHeight - 22}" fill="${color}" stroke="#ffffff55"/>
        <rect x="12" y="11" rx="2" width="${panelWidth - 24}" height="${sectionHeight - 22}" fill="url(#sheen)"/></g>`;
      }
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
    <g transform="translate(${left} ${topEdge})">
    <rect width="${width}" height="${height}" fill="${color}"/>${surface}
    <rect width="${width}" height="${height}" fill="url(#reflection)"/>
    ${material === 'alu' ? `<rect width="${width}" height="${height}" fill="url(#metal)"/>` : ''}
    <path d="M2 ${height}V2H${width - 2}V${height}Z" fill="none" stroke="#151b22" stroke-width="${material === 'insulated' ? 6 : 3}"/>
    <path d="M0 0H${width}V${height}H0Z" fill="none" stroke="#d3e2ef"/>
    <g transform="translate(${width / 2} ${height - sectionHeight / 2})"><rect x="-16" y="-4" width="32" height="8" rx="3" fill="#171c22" stroke="#cbd1d9"/>
    <path d="M-12 0h24" stroke="#697079" stroke-width="2"/></g></g>`;
}
