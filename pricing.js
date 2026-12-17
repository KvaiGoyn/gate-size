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

const rates = {
  rails: 950,
  paint: 550,
  customPaint: 1200,
  installation: 5500,
  installationPerM2: 800,
  smallDrive: 16000,
  mediumDrive: 23000,
  largeDrive: 37500,
};

function drivePrice(load) {
  if (load <= 8) return rates.smallDrive;
  if (load <= 14) return rates.mediumDrive;
  return rates.largeDrive;
}

function paintPrice(color, custom) {
  if (custom) return rates.customPaint;
  if (color === '#41484f' || color === '#f4f3ef') return 0;
  return rates.paint;
}

function decimal(value) {
  return String(value).replace('.', ',');
}

function estimate({ width, height }, options) {
  const material = materials[options.material];
  const profile = profiles[options.profile];
  const paint = paintPrice(options.color, options.custom);
  const colorName = options.custom ? options.color?.toUpperCase() : colors[options.color];

  const areaMm2 = width * height;
  const surface = areaMm2 / 1_000_000;
  const railsMm = width + 2 * height;
  const rails = railsMm / 1000;
  const motor = drivePrice(surface * material.factor);

  // Считаем в целых миллиметрах, чтобы не потерять полрубля при округлении.
  function areaCost(rate) {
    return Math.round(areaMm2 * rate / 1_000_000);
  }

  const installation = rates.installation + areaCost(rates.installationPerM2);
  const areaText = decimal(surface) + ' м²';
  const lines = [];

  function addLine(name, amount, rule) {
    lines.push({ name, amount, rule });
  }

  addLine(material.name, areaCost(material.rate), `${areaText} × ${material.rate} ₽`);
  addLine('Направляющие', Math.round(railsMm * rates.rails / 1000), `${decimal(rails)} м × ${rates.rails} ₽`);
  addLine('Рельеф · ' + profile.name, areaCost(profile.rate), `${areaText} × ${profile.rate} ₽`);
  addLine('Цвет · ' + colorName, areaCost(paint), `${areaText} × ${paint} ₽`);

  if (options.mount) {
    addLine('Монтаж', installation, `${rates.installation} ₽ + ${areaText} × ${rates.installationPerM2} ₽`);
  }
  if (options.drive) addLine('Электропривод', motor, '1 шт.');

  let total = 0;
  for (const line of lines) total += line.amount;
  if (!options.color) total = null;
  return { lines, surface, rails, installation, motor, total, paint };
}

if (typeof module !== 'undefined') module.exports = { estimate };
