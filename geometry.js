'use strict';

const limits = { width: [2000, 6000], height: [1800, 3500] };

function calculate(fields) {
  const values = {};
  const errors = {};
  for (const [key, [min, max]] of Object.entries(limits)) {
    const raw = String(fields[key] ?? '').trim();
    const value = Number(raw);
    if (!raw) errors[key] = 'Введите размер';
    else if (!/^\d+$/.test(raw)) errors[key] = 'Нужно целое число в мм';
    else if (value < min || value > max) errors[key] = `От ${min} до ${max} мм`;
    else values[key] = value;
  }
  return Object.keys(errors).length ? { errors } : { opening: values };
}
if (typeof module !== 'undefined') module.exports = { calculate, limits };
