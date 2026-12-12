// Taka in Words: amount -> Bangla / English words (lakh-crore system)
const BN_DIGITS = ['০','১','২','৩','৪','৫','৬','৭','৮','৯'];
const BN_0_99 = ['শূন্য','এক','দুই','তিন','চার','পাঁচ','ছয়','সাত','আট','নয়','দশ','এগারো','বারো','তেরো','চৌদ্দ','পনেরো','ষোলো','সতেরো','আঠারো','ঊনিশ',
'বিশ','একুশ','বাইশ','তেইশ','চব্বিশ','পঁচিশ','ছাব্বিশ','সাতাশ','আটাশ','ঊনত্রিশ',
'ত্রিশ','একত্রিশ','বত্রিশ','তেত্রিশ','চৌত্রিশ','পঁয়ত্রিশ','ছত্রিশ','সাঁইত্রিশ','আটত্রিশ','ঊনচল্লিশ',
'চল্লিশ','একচল্লিশ','বিয়াল্লিশ','তেতাল্লিশ','চুয়াল্লিশ','পঁয়তাল্লিশ','ছেচল্লিশ','সাতচল্লিশ','আটচল্লিশ','ঊনপঞ্চাশ',
'পঞ্চাশ','একান্ন','বাহান্ন','তিপ্পান্ন','চুয়ান্ন','পঞ্চান্ন','ছাপ্পান্ন','সাতান্ন','আটান্ন','ঊনষাট',
'ষাট','একষট্টি','বাষট্টি','তেষট্টি','চৌষট্টি','পঁয়ষট্টি','ছেষট্টি','সাতষট্টি','আটষট্টি','ঊনসত্তর',
'সত্তর','একাত্তর','বাহাত্তর','তিয়াত্তর','চুয়াত্তর','পঁচাত্তর','ছিয়াত্তর','সাতাত্তর','আটাত্তর','ঊনআশি',
'আশি','একাশি','বিরাশি','তিরাশি','চুরাশি','পঁচাশি','ছিয়াশি','সাতাশি','আটাশি','ঊননব্বই',
'নব্বই','একানব্বই','বিরানব্বই','তিরানব্বই','চুরানব্বই','পঁচানব্বই','ছিয়ানব্বই','সাতানব্বই','আটানব্বই','নিরানব্বই'];
const EN_ONES = ['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
const EN_TENS = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
const MAX = 10n ** 14n; // exclusive upper limit of the integer part

function toBnDigits(s) { return String(s).replace(/[0-9]/g, d => BN_DIGITS[d]); }
function toEnDigits(s) { return String(s).replace(/[০-৯]/g, d => String(BN_DIGITS.indexOf(d))); }

// 1234567 -> 12,34,567
function formatLakh(intStr) {
  if (intStr.length <= 3) return intStr;
  let rest = intStr.slice(0, -3);
  const last3 = intStr.slice(-3);
  const parts = [];
  while (rest.length > 2) { parts.unshift(rest.slice(-2)); rest = rest.slice(0, -2); }
  if (rest) parts.unshift(rest);
  return parts.join(',') + ',' + last3;
}

// Generic builder for numbers below one crore (n < 10,000,000)
function belowCrore(n, w) {
  const lakh = Math.floor(n / 1e5), th = Math.floor((n % 1e5) / 1e3),
        h = Math.floor((n % 1e3) / 100), r = n % 100, parts = [];
  if (lakh) parts.push(w.u99(lakh) + w.lakh);
  if (th) parts.push(w.u99(th) + w.thousand);
  if (h) parts.push(w.hundred(h));
  if (r) parts.push(w.u99(r, true));
  return parts.join(' ');
}
const EN = {
  lakh: ' Lakh', thousand: ' Thousand', crore: ' Crore',
  hundred: h => EN_ONES[h] + ' Hundred',
  u99: n => n < 20 ? EN_ONES[n] : EN_TENS[Math.floor(n / 10)] + (n % 10 ? '-' + EN_ONES[n % 10] : ''),
};
const BN = {
  lakh: ' লক্ষ', thousand: ' হাজার', crore: ' কোটি',
  hundred: h => BN_0_99[h] + 'শত',
  u99: n => BN_0_99[n],
};
function words(big, w) {
  if (big === 0n) return w === EN ? 'Zero' : 'শূন্য';
  const crore = Number(big / 10000000n), rem = Number(big % 10000000n), parts = [];
  if (crore) parts.push(belowCrore(crore, w).trim() + w.crore);
  if (rem) parts.push(belowCrore(rem, w));
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

// Parse text such as "1,23,456.50" or "১২৩৪৫৬.৫০". Returns {int: BigInt, paisa: 0..99, intStr} or {error}
function parseAmount(text) {
  let s = toEnDigits(String(text)).replace(/[,\s৳]|tk|taka|টাকা/gi, '');
  if (s === '') return { empty: true };
  if (!/^\d+(\.\d{0,2})?$/.test(s)) return { error: 'শুধু সংখ্যা লিখুন (সর্বোচ্চ ২ দশমিক ঘর)। Only digits, max 2 decimals.' };
  const [i, f = ''] = s.split('.');
  const intPart = BigInt(i);
  if (intPart >= MAX) return { error: 'সংখ্যাটি অনেক বড়। Number too large (max 99,99,99,99,99,999).' };
  return { int: intPart, paisa: Number((f + '00').slice(0, 2)), intStr: intPart.toString() };
}

function convert(text) {
  const p = parseAmount(text);
  if (p.empty || p.error) return p;
  const paisaEn = p.paisa ? EN.u99(p.paisa) + ' Paisa' : '';
  const paisaBn = p.paisa ? BN.u99(p.paisa) + ' পয়সা' : '';
  let en, bn;
  if (p.int === 0n && p.paisa) { en = paisaEn + ' Only'; bn = paisaBn + ' মাত্র'; }
  else {
    en = 'Taka ' + words(p.int, EN) + (p.paisa ? ' and ' + paisaEn : '') + ' Only';
    bn = words(p.int, BN) + ' টাকা' + (p.paisa ? ' ও ' + paisaBn : '') + ' মাত্র';
  }
  const grouped = formatLakh(p.intStr) + (p.paisa ? '.' + String(p.paisa).padStart(2, '0') : '');
  return { en, bn, digitsEn: grouped, digitsBn: toBnDigits(grouped) };
}

if (typeof module !== 'undefined') module.exports = { convert, parseAmount, formatLakh, toBnDigits, toEnDigits, words, EN, BN };

if (typeof document !== 'undefined') {
  const $ = id => document.getElementById(id);
  const input = $('amt');
  function update() {
    const r = convert(input.value);
    $('err').textContent = r.error || '';
    $('results').hidden = !!(r.empty || r.error);
    if (r.empty || r.error) return;
    $('o-bn').textContent = r.bn; $('o-en').textContent = r.en;
    $('o-dbn').textContent = '৳ ' + r.digitsBn + '/-'; $('o-den').textContent = 'Tk. ' + r.digitsEn + '/-';
  }
  input.addEventListener('input', update);
  ['120','1500.50','25000','1234567','10000000'].forEach(v => {
    const b = document.createElement('button'); b.className = 'chip small'; b.textContent = v;
    b.onclick = () => { input.value = v; update(); }; $('examples').appendChild(b);
  });
  document.querySelectorAll('[data-copy]').forEach(btn => btn.addEventListener('click', async () => {
    const t = $(btn.dataset.copy).textContent;
    try { await navigator.clipboard.writeText(t); btn.textContent = 'Copied ✓'; }
    catch (e) { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); btn.textContent = 'Copied ✓'; }
    setTimeout(() => btn.textContent = 'Copy', 1200);
  }));
}
