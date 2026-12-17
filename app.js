'use strict';

const $ = (id) => document.getElementById(id);
const form = document.querySelector('form');
const fields = Object.keys(limits);
const examples = form.querySelectorAll('.opening-example');
const caution =
  'Размеры приведены по замеру готового проёма. Размеры для заказа и условия монтажа уточните у установщика.';
const decimal = (n) => String(n).replace('.', ',');

function read() {
  return calculate({ width: $('width').value, height: $('height').value });
}

function draw(opening, options) {
  const scale = Math.min(458 / opening.width, 274 / opening.height);
  const w = opening.width * scale,
    h = opening.height * scale;
  const cx = 313,
    left = cx - w / 2,
    right = cx + w / 2;
  const floor = 221 + h / 2,
    y = floor - h,
    outer = 32;
  const arch = `M${left - outer} ${floor}V${y - outer}H${right + outer}V${floor}H${right}V${y}H${left}V${floor}Z`;
  $('architecture').innerHTML = `
    <rect x="${left}" y="${y}" width="${w}" height="${h}" fill="#0c294d"/>
    <path d="M${left} ${y}l14 14v${h - 28}l-14 14ZM${right} ${y}l-14 14v${h - 28}l14 14Z" fill="#98bfff30" stroke="#c3dfff"/>
    <path d="M${left} ${y}h${w}l-14 14H${left + 14}Z" fill="#98bfff30" stroke="#c3dfff"/>
    <path d="M${left + 14} ${floor - 14}H${right - 14}l24 30H${left - 10}Z" fill="#b1d2ff18"/>
    <path d="${arch}" fill="#70b5ff20"/>
    <path d="${arch}" fill="url(#hatch)" stroke="#e2f1ff" stroke-width="1.5"/>
    <path d="M${left - 56} ${floor}H${right + 56}" stroke="#e2f1ff" stroke-width="1.5"/>
    <ellipse cx="${cx}" cy="${floor + 3}" rx="${w * 0.6}" ry="12" fill="url(#shadow)"/>`;
  const dx = right + 61,
    dy = y - 57;
  const size = (
    x,
    y,
    n,
    angle,
  ) => `<g stroke="none" marker-start="none" marker-end="none" transform="translate(${x} ${y}) rotate(${angle})">
    <rect x="-49" y="-15" width="98" height="30" fill="var(--board)"/>
    <text text-anchor="middle" fill="#fff" y="6" font-weight="800" font-size="19">${n} мм</text></g>`;
  $('measurements').innerHTML = `
    <path d="M${left} ${y - 33}V${dy - 10}M${right} ${y - 33}V${dy - 10}M${right + 33} ${y}H${dx + 10}M${right + 33} ${floor}H${dx + 10}" stroke="#dbeafa"/>
    <g stroke="#dbeafa" stroke-width="1.4" marker-start="url(#arrow)" marker-end="url(#arrow)">
     <g class="width-mark"><path d="M${left} ${dy}H${right}"/>${size(cx, dy, opening.width, 0)}</g>
     <g class="height-mark"><path d="M${dx} ${y}V${floor}"/>${size(dx, y + h / 2, opening.height, -90)}</g>
    </g>`;
  $('door').innerHTML = panels({ left, y, w, h, opening, ...options });
  $('scheme').setAttribute(
    'aria-label',
    `Проём ${opening.width} на ${opening.height} мм. ${materials[options.material].name}, ${profiles[options.profile].name}, ${colors[options.color] || options.color}.`,
  );
}

function formulas({ opening }, cost) {
  return [
    `Площадь проёма · ${opening.width} × ${opening.height} ÷ 1 000 000 = ${decimal(cost.surface)} м²`,
    `Направляющие · (${opening.width} + 2 × ${opening.height}) ÷ 1 000 = ${decimal(cost.rails)} м`,
  ];
}
const rubles = new Intl.NumberFormat('ru-RU');
const money = (n) => (n == null ? '—' : rubles.format(n) + ' ₽');
const touched = new Set();

for (const [color, name] of [...Object.entries(colors), ['custom', 'Свой цвет']]) {
  const label = document.createElement('label');
  label.title = name;
  label.innerHTML = `<input type="radio" name="color" value="${color}" aria-label="${name}" ${color === '#41484f' ? 'checked' : ''}>
    <span style="--swatch:${color}">${color === 'custom' ? '＋' : ''}</span>`;
  $('palette').append(label);
}

function selection() {
  const choice = form.elements.color.value;
  const custom = choice === 'custom';
  const hex = $('hex').value.trim().replace(/^#/, '').toLowerCase();
  return {
    material: form.elements.material.value,
    profile: $('profile').value,
    custom,
    color: custom ? (/^[a-f0-9]{6}$/.test(hex) ? '#' + hex : null) : choice,
    mount: $('mount').checked,
    drive: $('drive').checked,
  };
}

function fieldStatus(key, message) {
  const show = message && (touched.has(key) || document.activeElement !== $(key));
  $(key + '-error').textContent = show ? message : '';
  $(key).setAttribute('aria-invalid', String(!!show));
}

function update() {
  const data = read();
  const options = selection();
  const cost = data.errors ? null : estimate(data.opening, options);
  const invalid = !!data.errors;
  const ready = !!options.color && cost?.total != null;
  $('bill-label').textContent = invalid || ready ? 'Смета' : 'Указать цвет';
  $('bill').disabled = invalid;
  $('jump').hidden = invalid;
  for (const key of fields) {
    fieldStatus(key, data.errors?.[key]);
    const range = $(key + '-range');
    if (!data.errors?.[key]) range.value = Number($(key).value);
    range.style.setProperty(
      '--pos',
      (100 * (range.valueAsNumber - range.min)) / (range.max - range.min) + '%',
    );
    range.setAttribute('aria-valuetext', range.value + ' мм');
  }
  for (const button of document.querySelectorAll('[data-step]')) {
    const { key, step } = button.dataset;
    button.disabled = !data.errors?.[key] && Number($(key).value) === limits[key][+step > 0 ? 1 : 0];
  }
  for (const button of examples) {
    button.setAttribute(
      'aria-pressed',
      String(
        !invalid &&
          Number(button.dataset.width) === data.opening.width &&
          Number(button.dataset.height) === data.opening.height,
      ),
    );
  }
  $('surface').textContent = invalid ? '—' : decimal(cost.surface) + ' м²';
  $('rails').textContent = invalid ? '—' : decimal(cost.rails) + ' м';
  $('custom-fields').hidden = !options.custom;
  fieldStatus('hex', !options.color ? 'Введите 6 знаков HEX, например #407BC4' : '');
  if (options.custom && options.color) $('picker').value = options.color;
  $('color-name').textContent =
    (options.custom ? 'Свой цвет' : colors[options.color]) +
    (cost?.paint ? ' · +' + money(cost.paint) + '/м²' : '');
  $('motor-price').textContent = cost ? '+' + money(cost.motor) : '';
  $('mount-price').textContent = cost ? '+' + money(cost.installation) : '';
  $('price').textContent = money(ready ? cost.total : null);
  const incomplete = invalid || !options.color;
  $('scheme').classList.toggle('incomplete', incomplete);
  $('scheme').setAttribute('aria-hidden', String(incomplete));
  $('empty').hidden = !incomplete;
  $('empty').textContent = invalid ? 'Укажите размеры проёма' : 'Проверьте код цвета';
  for (const id of ['download', 'show-estimate']) $(id).disabled = !ready;

  if (invalid) {
    $('answer').textContent = '—';
    $('formula').textContent = 'Исправьте значения в форме для расчёта.';
    return;
  }
  $('answer').innerHTML = `${data.opening.width} × ${data.opening.height} <span>мм</span>`;
  $('jump').querySelector('strong').textContent = $('sizes').hidden
    ? $('price').textContent
    : $('answer').textContent;
  $('formula').textContent = formulas(data, cost).join('\n\n');
  if (options.color) draw(data.opening, options);
}

function stage(configure) {
  const data = read();
  if (configure && data.errors) {
    fields.forEach((key) => touched.add(key));
    update();
    $(Object.keys(data.errors)[0]).focus();
    return;
  }
  $('sizes').hidden = configure;
  $('options').hidden = !configure;
  $('dimensions').setAttribute('aria-pressed', String(!configure));
  $('configure').setAttribute('aria-pressed', String(configure));
  update();
  if (matchMedia('(max-width: 940px)').matches) {
    if ($('result').getBoundingClientRect().top < 0) $('result').scrollIntoView({ block: 'start' });
  } else if (form.getBoundingClientRect().top < 0) form.scrollIntoView({ block: 'start' });
}
$('configure').onclick = $('next').onclick = () => {
  stage(true);
  if ($('sizes').hidden) $('configure').focus({ preventScroll: true });
};
$('dimensions').onclick = () => stage(false);
for (const button of examples) {
  button.onclick = () => {
    for (const key of fields) $(key).value = button.dataset[key];
    update();
  };
}
for (const btn of document.querySelectorAll('[data-step]'))
  btn.onclick = () => {
    const { key, step } = btn.dataset;
    const current = read().errors?.[key] ? $(key + '-range').valueAsNumber : Number($(key).value);
    const [min, max] = limits[key];
    $(key).value = Math.min(max, Math.max(min, current + Number(step)));
    update();
  };
form.oninput = ({ target }) => {
  if (target.type === 'range') $(target.id.replace('-range', '')).value = target.value;
  if (target.id === 'picker') $('hex').value = target.value.toUpperCase();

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
  $('jump').classList.toggle('visible', !entry.isIntersecting && entry.boundingClientRect.top < 0);
}).observe($('answer'));
form.onsubmit = (e) => e.preventDefault();
form.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' || !event.target.matches('input[inputmode], #hex')) return;
  event.preventDefault();
  touched.add(event.target.id);
  update();
  if (!$('sizes').hidden) $('next').click();
  else $('show-estimate').click();
});
form.onreset = () => {
  touched.clear();
  requestAnimationFrame(() => stage(false));
};

for (const btn of document.querySelectorAll('[data-close]'))
  btn.onclick = () => btn.closest('dialog').close();

function invoice() {
  const data = read(),
    options = selection();
  if (data.errors || !options.color) return;
  const cost = estimate(data.opening, options);
  if (cost.total == null) return;
  const variants = Object.entries(materials).map(([key, { name }]) => [
    name,
    estimate(data.opening, { ...options, material: key }).total,
    key,
  ]);
  const description = `Проём ${data.opening.width} × ${data.opening.height} мм · ${decimal(cost.surface)} м² · ${options.color.toUpperCase()}`;
  return { cost, options, variants, description, data };
}

function showInvoice() {
  const bill = invoice();
  if (!bill) {
    if (!read().errors) {
      stage(true);
      $('hex').focus();
    }
    return;
  }
  const { cost, variants, description, options } = bill;
  $('description').textContent = description;
  $('items').innerHTML = cost.lines
    .map(
      ([name, amount, rule]) =>
        `<div class="line"><div>${name}<small>${rule}</small></div><b>${money(amount)}</b></div>`,
    )
    .join('');
  $('grand-total').textContent = money(cost.total);
  $('comparison').innerHTML = variants
    .map(
      ([name, price, key]) =>
        `<button class="line" data-variant="${key}" aria-pressed="${options.material === key}"><span>${name}</span><b>${money(price)}</b></button>`,
    )
    .join('');
  $('invoice').showModal();
  $('invoice').scrollTop = 0;
}
$('comparison').onclick = (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  form.elements.material.value = button.dataset.variant;
  $('invoice').close();
  stage(true);
  form.querySelector('[name=material]:checked').focus({ preventScroll: true });
};
$('bill').onclick = $('show-estimate').onclick = showInvoice;
$('save').onclick = $('download').onclick = () => {
  const bill = invoice();
  if (!bill) return;
  const { cost, description, variants, data } = bill;
  const { width, height } = data.opening;
  const text = [
    'Проём · Учебная смета',
    description,
    ...formulas(data, cost),
    ...cost.lines.map(([label, price, rule]) => label + ' · ' + rule + ' = ' + money(price)),
    'Итого ' + money(cost.total),
    'Сравнение материалов с теми же опциями',
    ...variants.map(([label, price]) => label + ' · ' + money(price)),
    caution,
  ]
    .filter(Boolean)
    .join('\n\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob(['\ufeff', text], { type: 'text/plain;charset=utf-8' }));
  link.download = `Ворота-${width}x${height}.txt`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
};
update();
