// Radio Hub problem generator: math problems for General, Extra, and GROL Element 3.
// Every problem is built from a template, solved in code, and shown with the worked solution.
(function(root){
'use strict';
const PI2 = 2 * Math.PI;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const E12 = [1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
const std = (decMin, decMax) => pick(E12) * Math.pow(10, ri(decMin, decMax));

// 3 significant figures with an SI prefix: 4700 ohm -> "4.70 kΩ"
const PFX = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];
function sig(x, n) {
  if (x === 0 || !isFinite(x)) return String(x);
  const d = Math.floor(Math.log10(Math.abs(x)));
  const s = Number(x.toPrecision(n));
  const dec = Math.max(0, n - 1 - d);
  return s.toFixed(Math.min(dec, 6)).replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1');
}
function eng(x, unit, n) {
  n = n || 3;
  const ax = Math.abs(x);
  let p = PFX[PFX.length - 1];
  for (const q of PFX) { if (ax >= q[0] * 0.9995) { p = q; break; } }
  return sig(x / p[0], n) + ' ' + p[1] + unit;
}
// 'a' or 'an' before a spoken number: an 8, an 11, an 18, an 80, an 800
const art = s => /^(8|11|18)/.test(String(s).replace(/^[^0-9]*/, '')) && !/^1[0-79]/.test(String(s)) ? 'an ' + s : 'a ' + s;
const plain = (x, unit, n) => sig(x, n || 3) + (unit ? ' ' + unit : '');

// Build 4 distinct options from the right answer and mistake-based distractors.
function options(correct, wrongs, fmt) {
  const right = fmt(correct);
  const out = [right];
  for (const w of wrongs) {
    if (!isFinite(w) || w <= 0) continue;
    const r = w / correct;
    if (r > 30 || r < 1 / 30 || Math.abs(r - 1) < 0.08) continue; // skip absurd or near-duplicate values
    const s = fmt(w);
    if (!out.includes(s)) out.push(s);
    if (out.length === 4) break;
  }
  const mult = [2, 0.5, 10, 0.1, 3, 1 / 3, 1.5, 0.67, 4, 0.25];
  for (let i = 0; out.length < 4 && i < mult.length; i++) {
    const s = fmt(correct * mult[i]);
    if (!out.includes(s)) out.push(s);
  }
  // shuffle, track the right answer
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return { opts: out, correct: out.indexOf(right) };
}

const T = [];
function def(id, label, group, fn) { T.push({ id, label, group, fn }); }

def('ohm', "Ohm's law", 'DC circuits', () => {
  const R = std(1, 4), I = pick([0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.25, 0.5, 1, 2]);
  const E = I * R;
  const kind = pick(['E', 'I', 'R']);
  if (kind === 'E') {
    const o = options(E, [R / I, I / R, E * 10, E / 10], v => eng(v, 'V'));
    return { q: `What voltage drives ${eng(I, 'A')} through ${art(eng(R, 'Ω'))} resistor?`, ...o,
      work: [`E = I × R`, `E = ${eng(I, 'A')} × ${eng(R, 'Ω')} = ${eng(E, 'V')}`] };
  }
  if (kind === 'I') {
    const o = options(I, [E * R, R / E, I * 10, I / 10], v => eng(v, 'A'));
    return { q: `A ${eng(R, 'Ω')} resistor has ${eng(E, 'V')} across it. What current flows?`, ...o,
      work: [`I = E ÷ R`, `I = ${eng(E, 'V')} ÷ ${eng(R, 'Ω')} = ${eng(I, 'A')}`] };
  }
  const o = options(R, [E * I, I / E, R * 10, R / 10], v => eng(v, 'Ω'));
  return { q: `What resistance draws ${eng(I, 'A')} from ${art(eng(E, 'V'))} source?`, ...o,
    work: [`R = E ÷ I`, `R = ${eng(E, 'V')} ÷ ${eng(I, 'A')} = ${eng(R, 'Ω')}`] };
});

def('power', 'Power', 'DC circuits', () => {
  const kind = pick(['EI', 'IR', 'ER']);
  if (kind === 'EI') {
    const E = pick([12, 13.8, 24, 48, 120, 400]), I = pick([0.5, 1, 1.5, 2, 4, 8, 12, 20]);
    const P = E * I;
    const o = options(P, [E / I, E * I * I, P / 2, E + I], v => eng(v, 'W'));
    return { q: `A transmitter draws ${eng(I, 'A')} at ${eng(E, 'V')} DC. What is the DC input power?`, ...o,
      work: [`P = E × I`, `P = ${eng(E, 'V')} × ${eng(I, 'A')} = ${eng(P, 'W')}`] };
  }
  if (kind === 'IR') {
    const I = pick([0.1, 0.2, 0.5, 1, 2, 3]), R = std(0, 2);
    const P = I * I * R;
    const o = options(P, [I * R, I * I / R, R / I, 2 * I * R], v => eng(v, 'W'));
    return { q: `${eng(I, 'A')} flows through ${eng(R, 'Ω')}. How much power does the resistor dissipate?`, ...o,
      work: [`P = I² × R`, `P = (${eng(I, 'A')})² × ${eng(R, 'Ω')} = ${eng(P, 'W')}`] };
  }
  const E = pick([5, 9, 12, 24, 50, 100]), R = std(1, 3);
  const P = E * E / R;
  const o = options(P, [E / R, E * R, E * E * R, P * 2], v => eng(v, 'W'));
  return { q: `What power is dissipated when ${eng(E, 'V')} is applied across ${eng(R, 'Ω')}?`, ...o,
    work: [`P = E² ÷ R`, `P = (${eng(E, 'V')})² ÷ ${eng(R, 'Ω')} = ${eng(P, 'W')}`] };
});

def('resistors', 'Series and parallel resistors', 'DC circuits', () => {
  const n = pick([2, 2, 3]);
  const rs = Array.from({ length: n }, () => std(1, 3));
  const ser = rs.reduce((a, b) => a + b, 0), par = 1 / rs.reduce((a, b) => a + 1 / b, 0);
  const list = rs.map(r => eng(r, 'Ω')).join(', ');
  if (Math.random() < 0.5) {
    const o = options(ser, [par, ser / n, Math.max(...rs)], v => eng(v, 'Ω'));
    return { q: `What is the total resistance of ${list} in series?`, ...o, work: [`Series: R = R1 + R2${n > 2 ? ' + R3' : ''}`, `R = ${eng(ser, 'Ω')}`] };
  }
  const o = options(par, [ser, ser / n, Math.min(...rs) / 2], v => eng(v, 'Ω'));
  return { q: `What is the total resistance of ${list} in parallel?`, ...o,
    work: [`Parallel: 1/R = 1/R1 + 1/R2${n > 2 ? ' + 1/R3' : ''}`, `R = ${eng(par, 'Ω')}`, `The total is always smaller than the smallest resistor.`] };
});

def('capacitors', 'Series and parallel capacitors', 'AC components', () => {
  const n = pick([2, 3]);
  const cs = Array.from({ length: n }, () => std(-12, -7));
  const par = cs.reduce((a, b) => a + b, 0), ser = 1 / cs.reduce((a, b) => a + 1 / b, 0);
  const list = cs.map(c => eng(c, 'F')).join(', ');
  if (Math.random() < 0.5) {
    const o = options(par, [ser, par / n], v => eng(v, 'F'));
    return { q: `What is the total capacitance of ${list} in parallel?`, ...o,
      work: [`Capacitors in parallel add, like resistors in series.`, `C = ${eng(par, 'F')}`] };
  }
  const o = options(ser, [par, par / n], v => eng(v, 'F'));
  return { q: `What is the total capacitance of ${list} in series?`, ...o,
    work: [`Capacitors in series combine like resistors in parallel: 1/C = 1/C1 + 1/C2${n > 2 ? ' + 1/C3' : ''}`, `C = ${eng(ser, 'F')}`] };
});

def('xl', 'Inductive reactance', 'AC components', () => {
  const f = pick([3.5e6, 7e6, 10.1e6, 14e6, 21e6, 28e6, 146e6, 1e6, 500e3]), L = std(-7, -4);
  const X = PI2 * f * L;
  const o = options(X, [f * L, 1 / (PI2 * f * L), Math.PI * f * L], v => eng(v, 'Ω'));
  return { q: `What is the reactance of ${art(eng(L, 'H'))} inductor at ${eng(f, 'Hz')}?`, ...o,
    work: [`XL = 2π × f × L`, `XL = 6.283 × ${eng(f, 'Hz')} × ${eng(L, 'H')} = ${eng(X, 'Ω')}`, `Reactance rises with frequency.`] };
});

def('xc', 'Capacitive reactance', 'AC components', () => {
  const f = pick([3.5e6, 7e6, 14e6, 21e6, 28e6, 146e6, 1e6, 60, 1000]), C = std(-12, -7);
  const X = 1 / (PI2 * f * C);
  const o = options(X, [1 / (f * C), PI2 * f * C * 1e6, X * PI2], v => eng(v, 'Ω'));
  return { q: `What is the reactance of ${art(eng(C, 'F'))} capacitor at ${eng(f, 'Hz')}?`, ...o,
    work: [`XC = 1 ÷ (2π × f × C)`, `XC = 1 ÷ (6.283 × ${eng(f, 'Hz')} × ${eng(C, 'F')}) = ${eng(X, 'Ω')}`, `Reactance falls as frequency rises.`] };
});

def('resonance', 'Resonant frequency', 'AC components', () => {
  const L = std(-7, -4), C = std(-12, -9);
  const f = 1 / (PI2 * Math.sqrt(L * C));
  const o = options(f, [1 / (PI2 * L * C), 1 / Math.sqrt(L * C), PI2 * Math.sqrt(L * C) * 1e12], v => eng(v, 'Hz'));
  return { q: `What is the resonant frequency of a circuit with ${eng(L, 'H')} of inductance and ${eng(C, 'F')} of capacitance?`, ...o,
    work: [`f = 1 ÷ (2π × √(L × C))`, `√(L × C) = √(${eng(L, 'H')} × ${eng(C, 'F')}) = ${(Math.sqrt(L * C)).toExponential(3)} s`, `f = ${eng(f, 'Hz')}`] };
});

def('db', 'Decibels', 'Signals and gain', () => {
  const kind = pick(['toDb', 'toRatio', 'volt']);
  if (kind === 'toDb') {
    const r = pick([2, 4, 5, 8, 10, 20, 50, 100, 0.5, 0.25, 0.1]);
    const d = 10 * Math.log10(r);
    const o = options(Math.abs(d), [Math.abs(20 * Math.log10(r)), Math.abs(d) / 2, Math.abs(d) + 3, Math.abs(r)], v => plain(v, 'dB'));
    const opts = o.opts.map(s => (d < 0 ? '−' : '+') + s);
    return { q: `Power changes by a factor of ${r}. What is the change in dB?`, opts, correct: o.correct,
      work: [`dB = 10 × log10(power ratio)`, `dB = 10 × log10(${r}) = ${d.toFixed(2)} dB`, `Each 3 dB doubles or halves power. Each 10 dB is a factor of 10.`] };
  }
  if (kind === 'toRatio') {
    const d = pick([3, 6, 9, 10, 13, 20, 30]);
    const P = pick([5, 10, 25, 50, 100]);
    const out = P * Math.pow(10, d / 10);
    const o = options(out, [P * d, P * Math.pow(10, d / 20), P * 2 * d / 3], v => eng(v, 'W'));
    return { q: `A ${P} W signal goes through an amplifier with ${d} dB of gain. What is the output power?`, ...o,
      work: [`Ratio = 10^(dB ÷ 10) = 10^(${d} ÷ 10) = ${Math.pow(10, d / 10).toFixed(2)}`, `P = ${P} W × ${Math.pow(10, d / 10).toFixed(2)} = ${eng(out, 'W')}`] };
  }
  const r = pick([2, 4, 10, 0.5, 0.1]);
  const d = 20 * Math.log10(r);
  const o = options(Math.abs(d), [Math.abs(10 * Math.log10(r)), Math.abs(d) * 2, Math.abs(d) + 3, Math.abs(d) - 3], v => plain(v, 'dB'));
  const opts = o.opts.map(s => (d < 0 ? '−' : '+') + s);
  return { q: `Voltage across the same load changes by a factor of ${r}. What is the change in dB?`, opts, correct: o.correct,
    work: [`Voltage ratios use 20 × log10, because power follows voltage squared.`, `dB = 20 × log10(${r}) = ${d.toFixed(2)} dB`] };
});

def('antenna', 'Antenna length', 'Antennas and lines', () => {
  const f = pick([3.75, 7.15, 10.12, 14.2, 18.1, 21.3, 24.95, 28.4, 50.1, 146.52]);
  if (Math.random() < 0.5) {
    const L = 468 / f;
    const o = options(L, [234 / f, 936 / f, 984 / f], v => plain(v, 'ft'));
    return { q: `About how long is a half-wave dipole for ${f} MHz?`, ...o, work: [`Half-wave dipole (ft) ≈ 468 ÷ f (MHz)`, `468 ÷ ${f} = ${L.toFixed(2)} ft`] };
  }
  const L = 234 / f;
  const o = options(L, [468 / f, 117 / f, 984 / f], v => plain(v, 'ft'));
  return { q: `About how long is a quarter-wave vertical for ${f} MHz?`, ...o, work: [`Quarter-wave (ft) ≈ 234 ÷ f (MHz)`, `234 ÷ ${f} = ${L.toFixed(2)} ft`] };
});

def('wave', 'Wavelength and harmonics', 'Signals and gain', () => {
  if (Math.random() < 0.5) {
    const f = pick([1.9, 3.6, 7.1, 14.1, 21.1, 28.5, 50.2, 146, 222, 440, 915]);
    const w = 300 / f;
    const o = options(w, [f / 300, 150 / f, 984 / f], v => w >= 1 ? plain(v, 'm') : plain(v * 100, 'cm'));
    return { q: `What is the wavelength of ${art(f)} MHz signal?`, ...o, work: [`λ (m) = 300 ÷ f (MHz)`, `300 ÷ ${f} = ${w.toFixed(3)} m`] };
  }
  const f = pick([3.55, 7.04, 7.25, 14.07, 21.2]), n = pick([2, 3, 4, 5]);
  const h = f * n;
  const o = options(h, [f * (n - 1), f * (n + 1), f / n], v => plain(v, 'MHz', 4));
  return { q: `What is the ${['', '', '2nd', '3rd', '4th', '5th'][n]} harmonic of ${f} MHz?`, ...o, work: [`Harmonic n = n × fundamental`, `${n} × ${f} MHz = ${h.toFixed(3)} MHz`] };
});

def('swr', 'SWR from impedance', 'Antennas and lines', () => {
  const Z0 = pick([50, 50, 50, 75]);
  const RL = pick([12.5, 25, 37.5, 75, 100, 150, 200, 300, 450, 600].filter(r => r !== Z0));
  const s = Math.max(RL, Z0) / Math.min(RL, Z0);
  const o = options(s, [Math.abs(RL - Z0) / Z0 + 1, (RL + Z0) / Z0, s * s], v => sig(v, 3) + ':1');
  return { q: `A ${RL} Ω resistive load is fed with ${Z0} Ω coax. What is the SWR?`, ...o,
    work: [`For a resistive load, SWR = larger impedance ÷ smaller impedance`, `SWR = ${Math.max(RL, Z0)} ÷ ${Math.min(RL, Z0)} = ${sig(s, 3)}:1`] };
});

def('timeconst', 'Time constants', 'AC components', () => {
  const PCT = { 1: 63.2, 2: 86.5, 3: 95.0, 4: 98.2, 5: 99.3 };
  if (Math.random() < 0.6) {
    const R = std(3, 6), C = std(-9, -5);
    const tau = R * C;
    if (Math.random() < 0.5) {
      const o = options(tau, [R / C, 1 / (R * C), tau * 0.632], v => eng(v, 's'));
      return { q: `What is the time constant of ${eng(R, 'Ω')} in series with ${eng(C, 'F')}?`, ...o, work: [`τ = R × C`, `τ = ${eng(R, 'Ω')} × ${eng(C, 'F')} = ${eng(tau, 's')}`] };
    }
    const n = ri(1, 5);
    const o = options(PCT[n], Object.values(PCT).filter(p => p !== PCT[n]), v => sig(v, 3) + '%');
    return { q: `A capacitor charges through a resistor from a DC source. After ${n} time constant${n > 1 ? 's' : ''}, what percent of the applied voltage has it reached?`, ...o,
      work: [`Charge after n time constants = 1 − e^(−n)`, `1 − e^(−${n}) = ${PCT[n]}%`, `Memorize: 63.2, 86.5, 95.0, 98.2, 99.3%`] };
  }
  const L = std(-4, -1), R = std(1, 3);
  const tau = L / R;
  const o = options(tau, [L * R, R / L, tau * 2], v => eng(v, 's'));
  return { q: `What is the time constant of ${art(eng(L, 'H'))} inductor in series with ${eng(R, 'Ω')}?`, ...o, work: [`τ = L ÷ R`, `τ = ${eng(L, 'H')} ÷ ${eng(R, 'Ω')} = ${eng(tau, 's')}`] };
});

def('transformer', 'Transformers', 'AC components', () => {
  const np = pick([100, 200, 400, 500, 1000, 1200, 2250]), ns = pick([10, 20, 50, 100, 250, 500, 600]);
  if (np === ns) return T.find(t => t.id === 'transformer').fn();
  if (Math.random() < 0.5) {
    const vp = pick([12, 24, 120, 240]);
    const vs = vp * ns / np;
    const o = options(vs, [vp * np / ns, vp * Math.pow(ns / np, 2), vp], v => eng(v, 'V'));
    return { q: `A transformer has ${np} primary turns and ${ns} secondary turns. With ${vp} V on the primary, what is the secondary voltage?`, ...o,
      work: [`Vs = Vp × (Ns ÷ Np)`, `Vs = ${vp} × (${ns} ÷ ${np}) = ${eng(vs, 'V')}`] };
  }
  const zs = pick([4, 8, 16, 50, 300, 600]);
  const zp = zs * Math.pow(np / ns, 2);
  const o = options(zp, [zs * np / ns, zs * Math.pow(ns / np, 2), zs * ns / np], v => eng(v, 'Ω'));
  return { q: `A transformer with ${art(np)}:${ns} turns ratio has ${art(zs)} Ω load on the secondary. What impedance does the primary present?`, ...o,
    work: [`Impedance transforms by the turns ratio squared: Zp = Zs × (Np ÷ Ns)²`, `Zp = ${zs} × (${np} ÷ ${ns})² = ${eng(zp, 'Ω')}`] };
});

def('pep', 'PEP and RMS', 'Signals and gain', () => {
  if (Math.random() < 0.55) {
    const vpp = pick([100, 200, 300, 400, 500, 600]), R = 50;
    const vrms = vpp / 2 * 0.7071, pep = vrms * vrms / R;
    const o = options(pep, [vpp * vpp / R, (vpp / 2) * (vpp / 2) / R, vpp * 0.7071 * vpp * 0.7071 / R / 2 * 4], v => eng(v, 'W'));
    return { q: `An unmodulated carrier shows ${vpp} V peak-to-peak across ${art(R)} Ω dummy load. What is the PEP output?`, ...o,
      work: [`Vpeak = Vpp ÷ 2 = ${vpp / 2} V`, `Vrms = Vpeak × 0.707 = ${vrms.toFixed(1)} V`, `PEP = Vrms² ÷ R = ${vrms.toFixed(1)}² ÷ ${R} = ${eng(pep, 'W')}`] };
  }
  const kind = pick(['pk2rms', 'rms2pk', 'rms2pp']);
  const v = pick([10, 12, 50, 100, 120, 170]);
  if (kind === 'pk2rms') { const r = v * 0.7071; const o = options(r, [v * 1.414, v / 2, v * 0.637], x => eng(x, 'V')); return { q: `A sine wave peaks at ${v} V. What is its RMS voltage?`, ...o, work: [`Vrms = Vpeak × 0.707`, `${v} × 0.707 = ${r.toFixed(2)} V`] }; }
  if (kind === 'rms2pk') { const r = v * 1.4142; const o = options(r, [v * 0.707, v * 2.828, v * 2], x => eng(x, 'V')); return { q: `A sine wave measures ${v} V RMS. What is its peak voltage?`, ...o, work: [`Vpeak = Vrms × 1.414`, `${v} × 1.414 = ${r.toFixed(2)} V`] }; }
  const r = v * 2.8284; const o = options(r, [v * 1.414, v * 2, v * 0.707], x => eng(x, 'V'));
  return { q: `A sine wave measures ${v} V RMS. What is its peak-to-peak voltage?`, ...o, work: [`Vpp = Vrms × 2.828 (that is 1.414 × 2)`, `${v} × 2.828 = ${r.toFixed(1)} V`] };
});

def('erp', 'Effective radiated power', 'Antennas and lines', () => {
  const P = pick([25, 50, 100, 150, 200]), loss = pick([1, 2, 3, 4]), gain = pick([3, 4, 6, 7, 9, 10]);
  const net = gain - loss, erp = P * Math.pow(10, net / 10);
  const o = options(erp, [P * Math.pow(10, (gain + loss) / 10), P * (gain - loss), P * Math.pow(10, gain / 10)], v => eng(v, 'W'));
  return { q: `A repeater runs ${P} W into feed line with ${loss} dB of loss and an antenna with ${gain} dBd of gain. What is the ERP?`, ...o,
    work: [`Net gain = ${gain} − ${loss} = ${net} dB`, `ERP = ${P} × 10^(${net} ÷ 10) = ${eng(erp, 'W')}`] };
});

def('impedance', 'Impedance of R and X', 'AC components', () => {
  const R = pick([30, 40, 50, 60, 75, 100, 120]), X = pick([20, 30, 40, 50, 80, 100, 160]);
  const Z = Math.hypot(R, X), ang = Math.atan(X / R) * 180 / Math.PI;
  const cap = Math.random() < 0.5;
  if (Math.random() < 0.6) {
    const o = options(Z, [R + X, Math.abs(R - X), R * X / (R + X)], v => eng(v, 'Ω'));
    return { q: `What is the impedance magnitude of ${R} Ω of resistance in series with ${X} Ω of ${cap ? 'capacitive' : 'inductive'} reactance?`, ...o,
      work: [`|Z| = √(R² + X²)`, `|Z| = √(${R}² + ${X}²) = ${Z.toFixed(1)} Ω`] };
  }
  const o = options(ang, [90 - ang, Math.atan(R / X) * 180 / Math.PI + 5, ang / 2], v => sig(v, 3) + '°');
  return { q: `${R} Ω of resistance is in series with ${X} Ω of ${cap ? 'capacitive' : 'inductive'} reactance. What is the phase angle magnitude?`, ...o,
    work: [`θ = arctan(X ÷ R)`, `θ = arctan(${X} ÷ ${R}) = ${ang.toFixed(1)}°, ${cap ? 'current leads voltage (capacitive)' : 'voltage leads current (inductive)'}`] };
});

def('q', 'Q and bandwidth', 'AC components', () => {
  const f = pick([1.8e6, 3.7e6, 7.1e6, 14.2e6, 455e3, 10.7e6]), Q = pick([10, 25, 50, 75, 100, 118, 150, 187]);
  const bw = f / Q;
  if (Math.random() < 0.5) {
    const o = options(bw, [f * Q, bw / 2, Q / f * 1e9], v => eng(v, 'Hz'));
    return { q: `What is the half-power bandwidth of a resonant circuit at ${eng(f, 'Hz')} with a Q of ${Q}?`, ...o, work: [`BW = f ÷ Q`, `BW = ${eng(f, 'Hz')} ÷ ${Q} = ${eng(bw, 'Hz')}`] };
  }
  const o = options(Q, [bw / f * 1e4, Q * 2, Q / 2], v => sig(v, 3));
  return { q: `A circuit resonant at ${eng(f, 'Hz')} has a half-power bandwidth of ${eng(bw, 'Hz')}. What is its Q?`, ...o, work: [`Q = f ÷ BW`, `Q = ${eng(f, 'Hz')} ÷ ${eng(bw, 'Hz')} = ${sig(Q, 3)}`] };
});

def('period', 'Frequency and period', 'Signals and gain', () => {
  if (Math.random() < 0.5) {
    const f = pick([60, 400, 1000, 1e4, 1e6, 7.1e6, 146e6]);
    const t = 1 / f;
    const o = options(t, [f, 1 / (PI2 * f), t * 10], v => eng(v, 's'));
    return { q: `What is the period of ${art(eng(f, 'Hz'))} signal?`, ...o, work: [`T = 1 ÷ f`, `T = 1 ÷ ${eng(f, 'Hz')} = ${eng(t, 's')}`] };
  }
  const t = pick([1e-3, 2e-6, 0.5e-6, 10e-9, 100e-9, 20e-3]);
  const f = 1 / t;
  const o = options(f, [t * 1e9, f / PI2, f * 10], v => eng(v, 'Hz'));
  return { q: `A waveform repeats every ${eng(t, 's')}. What is its frequency?`, ...o, work: [`f = 1 ÷ T`, `f = 1 ÷ ${eng(t, 's')} = ${eng(f, 'Hz')}`] };
});

function generate(ids) {
  const pool = ids && ids.length ? T.filter(t => ids.includes(t.id)) : T;
  const t = pick(pool);
  for (let tries = 0; tries < 8; tries++) {
    const p = t.fn();
    if (p.opts.length === 4 && p.correct >= 0) return { topic: t.id, label: t.label, ...p };
  }
  throw new Error('generator failed: ' + t.id);
}

const api = { templates: T.map(t => ({ id: t.id, label: t.label, group: t.group })), generate, eng, _T: T };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RadioGen = api;
})(typeof window !== 'undefined' ? window : globalThis);
