'use strict';

const materials = {
  steel: { name: 'Сталь', rate: 6200, factor: 1 },
  alu: { name: 'Алюминий', rate: 7800, factor: 0.7 },
  insulated: { name: 'Сэндвич', rate: 9400, factor: 1.3 },
};
const profiles = {
  flat: { name: 'Гладкий', rate: 0 },
  rib: { name: 'Полосы', rate: 350 },
  panel: { name: 'Филёнка', rate: 700 },
};
const colors = {
  '#41484f': 'Графит',
  '#f4f3ef': 'Белый',
  '#c4c9ce': 'Серебро',
  '#724738': 'Орех',
  '#90383e': 'Бордо',
  '#266154': 'Хвоя',
};
const roundArea = (mm2, rate) => Math.round((mm2 * rate) / 1e6);

// Учебные тарифы. Каждая строка округляется до рублей до сложения.
function estimate({ width, height }, { material, profile, color, custom, mount, drive }) {
  const area = width * height;
  const surface = area / 1e6;
  const squareMeters = String(surface).replace('.', ',') + ' м²';
  const rails = (width + 2 * height) / 1000;
  const sheet = materials[material];
  const finish = profiles[profile];
  const paint = custom ? 1200 : ['#41484f', '#f4f3ef'].includes(color) ? 0 : 550;
  const load = (area * Math.round(sheet.factor * 10)) / 1e7;
  const motor = load <= 8 ? 16000 : load <= 14 ? 23000 : 37500;
  const lines = [
    [sheet.name, roundArea(area, sheet.rate), squareMeters + ' × ' + sheet.rate + ' ₽'],
    [
      'Направляющие',
      Math.round(((width + 2 * height) * 950) / 1000),
      rails.toString().replace('.', ',') + ' м × 950 ₽',
    ],
    ['Рельеф · ' + finish.name, roundArea(area, finish.rate), squareMeters + ' × ' + finish.rate + ' ₽'],
    [
      'Цвет · ' + (custom ? color?.toUpperCase() : colors[color]),
      roundArea(area, paint),
      squareMeters + ' × ' + paint + ' ₽',
    ],
  ];
  const installation = 5500 + roundArea(area, 800);
  if (mount) lines.push(['Монтаж', installation, '5500 ₽ + ' + squareMeters + ' × 800 ₽']);
  if (drive) lines.push(['Электропривод', motor, '1 шт.']);
  const total = color ? lines.reduce((sum, [, amount]) => sum + amount, 0) : null;
  return { lines, surface, rails, installation, motor, total, paint };
}

if (typeof module !== 'undefined') module.exports = { estimate };
