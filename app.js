'use strict';

const byId = (id) => document.getElementById(id);
const form = document.querySelector('form');
const fields = Object.keys(limits);
const stepButtons = form.querySelectorAll('[data-step]');
const examples = form.querySelectorAll('.opening-example');
const caution =
  'Размеры приведены по замеру готового проёма. Размеры для заказа и условия монтажа уточните у установщика.';

const rubles = new Intl.NumberFormat('ru-RU');
const money = (n) => (n == null ? '—' : rubles.format(n) + ' ₽');
const touched = new Set();

function readDimensions() {
  return calculate({ width: byId('width').value, height: byId('height').value });
}

function formulas({ opening }, cost) {
  return [
    `Площадь проёма · ${opening.width} × ${opening.height} ÷ 1 000 000 = ${decimal(cost.surface)} м²`,
    `Направляющие · (${opening.width} + 2 × ${opening.height}) ÷ 1 000 = ${decimal(cost.rails)} м`,
  ];
}

function fillOptions() {
  const cards = document.querySelector('.materials');
  for (const [key, material] of Object.entries(materials)) {
    const label = document.createElement('label');
    label.innerHTML = `
      <input name="material" type="radio" value="${key}">
      <i></i>${material.name}<small>${money(material.rate)}/м²</small>`;
    label.querySelector('input').defaultChecked = key === 'steel';
    cards.append(label);
  }

  for (const [key, profile] of Object.entries(profiles)) {
    const extra = profile.rate ? ' · +' + money(profile.rate) + '/м²' : '';
    byId('profile').add(new Option(profile.name + extra, key));
  }

  for (const [color, name] of Object.entries({ ...colors, custom: 'Свой цвет' })) {
    const label = document.createElement('label');
    label.title = name;
    label.innerHTML = `
      <input type="radio" name="color" value="${color}" aria-label="${name}">
      <span style="--swatch:${color}">${color === 'custom' ? '＋' : ''}</span>`;
    label.querySelector('input').defaultChecked = color === '#41484f';
    byId('palette').append(label);
  }
}

function showRates() {
  for (const field of document.querySelectorAll('[data-rate]')) {
    field.textContent = money(rates[field.dataset.rate]);
  }
  const { alu, steel, insulated } = materials;
  byId('factors').textContent = `${decimal(alu.factor)}, ${steel.factor} и ${decimal(insulated.factor)}`;
}

function readOptions() {
  const choice = form.elements.color.value;
  const custom = choice === 'custom';
  const hex = byId('hex').value.trim().replace(/^#/, '').toLowerCase();
  let color = choice;
  if (custom) color = /^[a-f0-9]{6}$/.test(hex) ? '#' + hex : null;
  return {
    material: form.elements.material.value,
    profile: byId('profile').value,
    custom,
    color,
    mount: byId('mount').checked,
    drive: byId('drive').checked,
  };
}

function fieldStatus(key, message) {
  const show = message && (touched.has(key) || document.activeElement !== byId(key));
  byId(key + '-error').textContent = show ? message : '';
  byId(key).setAttribute('aria-invalid', String(!!show));
}

function syncDimensions({ opening, errors = {} }) {
  for (const key of fields) {
    const input = byId(key);
    const range = byId(key + '-range');
    const [min, max] = limits[key];
    fieldStatus(key, errors[key]);

    // Введённый вручную размер сохраняется даже между делениями ползунка.
    if (!errors[key]) range.value = Number(input.value);
    const percent = 100 * (range.valueAsNumber - min) / (max - min);
    range.style.setProperty('--pos', percent + '%');
    range.setAttribute('aria-valuetext', range.value + ' мм');
  }

  for (const button of stepButtons) {
    const { key, step } = button.dataset;
    const [min, max] = limits[key];
    const boundary = Number(step) > 0 ? max : min;
    button.disabled = !errors[key] && Number(byId(key).value) === boundary;
  }

  for (const button of examples) {
    const { width, height } = button.dataset;
    const selected = Number(width) === opening?.width && Number(height) === opening?.height;
    button.setAttribute('aria-pressed', selected);
  }
}

function showColor(options, cost) {
  byId('custom-fields').hidden = !options.custom;
  fieldStatus('hex', !options.color ? 'Введите 6 знаков HEX, например #407BC4' : '');
  if (options.custom && options.color) byId('picker').value = options.color;
  byId('color-name').textContent =
    (options.custom ? 'Свой цвет' : colors[options.color]) +
    (cost?.paint ? ' · +' + money(cost.paint) + '/м²' : '');
}

function showResult(data, options, cost) {
  const invalid = !data.opening;
  const ready = cost?.total != null;
  byId('bill-label').textContent = invalid || ready ? 'Смета' : 'Указать цвет';
  byId('bill').disabled = invalid;
  byId('jump').hidden = invalid;
  byId('surface').textContent = invalid ? '—' : decimal(cost.surface) + ' м²';
  byId('rails').textContent = invalid ? '—' : decimal(cost.rails) + ' м';
  byId('motor-price').textContent = cost ? '+' + money(cost.motor) : '';
  byId('mount-price').textContent = cost ? '+' + money(cost.installation) : '';
  byId('price').textContent = money(cost?.total);
  byId('scheme').classList.toggle('incomplete', !ready);
  byId('scheme').setAttribute('aria-hidden', !ready);
  byId('empty').hidden = ready;
  byId('empty').textContent = invalid ? 'Укажите размеры проёма' : 'Проверьте код цвета';
  for (const id of ['download', 'show-estimate']) byId(id).disabled = !ready;

  if (invalid) {
    byId('answer').textContent = '—';
    byId('formula').textContent = 'Исправьте значения в форме для расчёта.';
    return;
  }
  byId('answer').innerHTML = `${data.opening.width} × ${data.opening.height} <span>мм</span>`;
  byId('jump').querySelector('strong').textContent = byId('sizes').hidden
    ? byId('price').textContent
    : byId('answer').textContent;
  byId('formula').textContent = formulas(data, cost).join('\n\n');
  if (options.color) draw(data.opening, options);
}

function update() {
  const data = readDimensions();
  const options = readOptions();
  const cost = data.opening ? estimate(data.opening, options) : null;

  syncDimensions(data);
  showColor(options, cost);
  showResult(data, options, cost);
}

function showOptions(configure) {
  const data = readDimensions();
  if (configure && data.errors) {
    fields.forEach((key) => touched.add(key));
    update();
    byId(Object.keys(data.errors)[0]).focus();
    return;
  }
  byId('sizes').hidden = configure;
  byId('options').hidden = !configure;
  byId('dimensions').setAttribute('aria-pressed', String(!configure));
  byId('configure').setAttribute('aria-pressed', String(configure));
  update();
  const panel = matchMedia('(max-width: 940px)').matches ? byId('result') : form;
  if (panel.getBoundingClientRect().top < 0) panel.scrollIntoView({ block: 'start' });
}

function buildInvoice() {
  const data = readDimensions();
  const options = readOptions();
  if (data.errors || !options.color) return;
  const cost = estimate(data.opening, options);
  const variants = [];
  for (const [key, material] of Object.entries(materials)) {
    const price = estimate(data.opening, { ...options, material: key }).total;
    variants.push({ key, name: material.name, price });
  }
  const description = `Проём ${data.opening.width} × ${data.opening.height} мм · ${decimal(cost.surface)} м² · ${options.color.toUpperCase()}`;
  return { cost, options, variants, description, data };
}

function showInvoice() {
  const bill = buildInvoice();
  if (!bill) {
    if (!readDimensions().errors) {
      showOptions(true);
      byId('hex').focus();
    }
    return;
  }
  const { cost, variants, description, options } = bill;
  byId('description').textContent = description;
  byId('items').innerHTML = cost.lines
    .map(
      ({ name, amount, rule }) =>
        `<div class="line"><div>${name}<small>${rule}</small></div><b>${money(amount)}</b></div>`,
    )
    .join('');
  byId('grand-total').textContent = money(cost.total);
  byId('comparison').innerHTML = variants
    .map(
      ({ name, price, key }) =>
        `<button class="line" data-variant="${key}" aria-pressed="${options.material === key}"><span>${name}</span><b>${money(price)}</b></button>`,
    )
    .join('');
  byId('invoice').showModal();
  byId('invoice').scrollTop = 0;
}

function saveInvoice() {
  const bill = buildInvoice();
  if (!bill) return;
  const { cost, description, variants, data } = bill;
  const { width, height } = data.opening;
  const text = [
    'Проём · Учебная смета',
    description,
    ...formulas(data, cost),
    ...cost.lines.map(({ name, amount, rule }) => name + ' · ' + rule + ' = ' + money(amount)),
    'Итого ' + money(cost.total),
    'Сравнение материалов с теми же опциями',
    ...variants.map(({ name, price }) => name + ' · ' + money(price)),
    caution,
  ].join('\n\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob(['\ufeff', text], { type: 'text/plain;charset=utf-8' }));
  link.download = `Ворота-${width}x${height}.txt`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}

// Обработка действий в форме
byId('configure').onclick = byId('next').onclick = () => {
  showOptions(true);
  if (byId('sizes').hidden) byId('configure').focus({ preventScroll: true });
};
byId('dimensions').onclick = () => showOptions(false);
for (const button of examples) {
  button.onclick = () => {
    for (const key of fields) byId(key).value = button.dataset[key];
    update();
  };
}
for (const btn of stepButtons) {
  btn.onclick = () => {
    const { key, step } = btn.dataset;
    let current = Number(byId(key).value);
    if (readDimensions().errors?.[key]) current = byId(key + '-range').valueAsNumber;
    const [min, max] = limits[key];
    byId(key).value = Math.min(max, Math.max(min, current + Number(step)));
    update();
  };
}
form.oninput = ({ target }) => {
  if (target.type === 'range') byId(target.id.replace('-range', '')).value = target.value;
  if (target.id === 'picker') byId('hex').value = target.value.toUpperCase();

  update();
};
form.addEventListener('focusin', ({ target }) => touched.delete(target.id));
form.addEventListener('focusout', ({ target }) => {
  if ([...fields, 'hex'].includes(target.id)) {
    touched.add(target.id);
    update();
  }
});
new IntersectionObserver(([entry]) => {
  byId('jump').classList.toggle('visible', !entry.isIntersecting && entry.boundingClientRect.top < 0);
}).observe(byId('answer'));
form.onsubmit = (e) => e.preventDefault();
form.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' || !event.target.matches('input[inputmode], #hex')) return;
  event.preventDefault();
  touched.add(event.target.id);
  update();
  if (!byId('sizes').hidden) byId('next').click();
  else byId('show-estimate').click();
});
form.onreset = () => {
  touched.clear();
  requestAnimationFrame(() => showOptions(false));
};

document.querySelector('[data-close]').onclick = () => byId('invoice').close();

byId('comparison').onclick = (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  form.elements.material.value = button.dataset.variant;
  byId('invoice').close();
  showOptions(true);
  form.querySelector('[name=material]:checked').focus({ preventScroll: true });
};
byId('bill').onclick = byId('show-estimate').onclick = showInvoice;
byId('save').onclick = byId('download').onclick = saveInvoice;

fillOptions();
showRates();
update();
