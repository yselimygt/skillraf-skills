// Bulucu: Türkçe ekleri hoş gören, sözcük nadirliğine göre puanlayan arama. Tarayıcıda çalışır.
const duz = (s) => s.toLocaleLowerCase('tr').replace(/c#/g, 'csharp').replace(/(^|[^a-z0-9])\.net\b/g, '$1dotnet').replace(/[ıi̇]/g, 'i').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\be[- ](posta|mail)/g, 'e$1');
const sozcukler = (s) => duz(s).split(/[^a-z0-9]+/).filter((w) => w.length > 1);
const BOS = new Set(sozcukler('bir ve ile için bu şu ne mi mı da de istiyorum istiyoruz isterim lazım gerek yaz yazmak yazar yazmalı hazırla hazırlamak hazırlar oluştur oluşturmak oluşturur write create bana benim olan gibi nasıl yapmak yap yapan etmek the an to of for my me want need with and or in on is it that how do make please under over about into şey skill agent der die das und oder ein eine einen einem einer für ich will möchte mit von zu zum zur im den dem des ist sind wie mein meine meinen mir bitte brauche machen erstellen schreiben finden suchen'));

/** Bir skill'in aranabilir sözcükleri ve ağırlıkları: [sözcük, puan][] */
export function sozcukDizini(s, kategoriAdlari) {
  const m = new Map();
  const ekle = (metin, p) => sozcukler(metin).forEach((w) => { if (!BOS.has(w)) m.set(w, Math.max(m.get(w) ?? 0, p)); });
  for (const d of ['tr', 'en', 'de']) { if (!s[d]) continue; ekle(s[d].ne, 1.5); ekle(s[d].zaman.join(' '), 1.5); if (!s[d].otomatik) ekle(s[d].ornek, 1); ekle(s[d].ozet, 3); }
  kategoriAdlari.forEach((k) => ekle(k, 2));
  ekle(s.depo, 2); ekle(s.arama.join(' '), s.tr.otomatik ? 3 : 7); ekle(s.id, 7);
  return [...m];
}

function uyum(q, w) {
  if (q === w) return 1;
  let n = 0;
  while (n < q.length && n < w.length && q[n] === w[n]) n++;
  if (n === q.length && n >= 2) return n >= 5 || (n === 4 && w.length <= 6) ? 0.85 : 0.6;
  if (n === w.length && n >= 4) return n / q.length >= 0.45 ? 0.8 : 0;
  // Ortak kök + iki tarafta kısa ek.
  return n >= 5 && q.length - n <= 4 && w.length - n <= 4 && n / Math.max(q.length, w.length) >= 0.6 ? 0.55 : 0;
}

/** @param {{id:string, m:[string,number][]}[]} dizin @returns {string[]|null} sıralı kimlikler; sorgu boşsa null */
export function ara(dizin, sorgu) {
  const q = [...new Set(sozcukler(sorgu))];
  const anlamli = q.filter((w) => !BOS.has(w));
  if (!anlamli.length) return q.length ? [] : null;
  const sonuc = dizin.map((s) => ({ id: s.id, puan: 0, tutan: 0, guclu: 0 }));
  for (const w of anlamli) {
    const p = dizin.map(({ m }) => { let en = 0; for (const [k, a] of m) { if (a > en) { const u = uyum(w, k) * a; if (u > en) en = u; } } return en; });
    const adet = p.filter(Boolean).length;
    if (!adet) continue;
    const nadir = Math.log(1 + dizin.length / adet);
    p.forEach((v, i) => { if (v) { sonuc[i].puan += v * nadir; sonuc[i].tutan++; sonuc[i].guclu = Math.max(sonuc[i].guclu, v); } });
  }
  sonuc.forEach((r) => { r.puan *= 0.4 + 0.6 * (r.tutan / anlamli.length); });
  // Birden çok sözcükten yalnızca biri, o da zayıf tutuyorsa sonuç sayılmaz.
  if (anlamli.length > 1) sonuc.forEach((r) => { if (r.tutan === 1 && r.guclu < 4) r.puan = 0; });
  sonuc.sort((x, y) => y.puan - x.puan);
  const esik = Math.max((sonuc[0]?.puan ?? 0) * 0.3, 1);
  const idler = sonuc.filter((r) => r.puan >= esik).map((r) => r.id);
  // Ortak sözcükleri olan paketlerde tam kimlik her zaman önce gelir.
  const tam = sorgu.trim().toLowerCase();
  if (dizin.some((s) => s.id === tam)) return [tam, ...idler.filter((id) => id !== tam)].slice(0, 12);
  return idler.slice(0, 12);
}
