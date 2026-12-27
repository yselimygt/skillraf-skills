#!/usr/bin/env node
// SkillRaf kütüphanesinde arar. Node.js 18+ yeterli, paket gerekmez.
// Tek ağ isteği aşağıdaki listeyi indirir; arama sözcükleri gönderilmez.
import { ara, sozcukDizini } from './arama.mjs';

const SITE = 'https://yselimygt.github.io/viperadev-skills/';
const LISTE = process.env.SKILL_BUL_LISTE || `${SITE}katalog.json`;
const AGENTLAR = ['claude-code', 'codex', 'cursor', 'gemini-cli', 'github-copilot'];
const M = {
  tr: { kullanim: 'Kullanım: node bul.mjs "ihtiyaç" [--dil tr|en|de] [--agent ad] | --hepsi', yok: 'Kütüphanede uygun skill bulunamadı. Başka sözcüklerle deneyin.', ne: 'Ne yapar', zaman: 'Ne zaman', gerek: 'Gerekenler', betik: 'Betik', betikVar: (n) => `${n} betik dosyası içeriyor, kurmadan önce incelenmeli`, uyari: 'Uyarı', lisans: 'Lisans', sayfa: 'Sayfa', kaynak: 'Kaynak', kur: 'Kurulum', ag: 'Liste indirilemedi', bozuk: 'İndirilen listede okunabilir kayıt yok', agent: 'Bilinmeyen araç' },
  en: { kullanim: 'Usage: node bul.mjs "need" [--dil tr|en|de] [--agent name] | --hepsi', yok: 'No matching skill in the library. Try other words.', ne: 'What it does', zaman: 'When', gerek: 'Requirements', betik: 'Scripts', betikVar: (n) => `contains ${n} script file(s), review before installing`, uyari: 'Warning', lisans: 'License', sayfa: 'Page', kaynak: 'Source', kur: 'Install', ag: 'Could not download the list', bozuk: 'The downloaded list has no readable entries', agent: 'Unknown tool' },
  de: { kullanim: 'Aufruf: node bul.mjs "Bedarf" [--dil tr|en|de] [--agent Name] | --hepsi', yok: 'Kein passender Skill in der Bibliothek. Versuchen Sie andere Wörter.', ne: 'Funktion', zaman: 'Wann', gerek: 'Voraussetzungen', betik: 'Skripte', betikVar: (n) => `enthält ${n} Skriptdatei(en), vor der Installation prüfen`, uyari: 'Warnung', lisans: 'Lizenz', sayfa: 'Seite', kaynak: 'Quelle', kur: 'Installation', ag: 'Die Liste konnte nicht geladen werden', bozuk: 'Die geladene Liste enthält keine lesbaren Einträge', agent: 'Unbekanntes Werkzeug' },
};

// Uzaktan gelen metin tek satıra indirilir; terminal denetim ve yazı yönü karakterleri atılır.
const temiz = (s) => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u061c\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]+/g, ' ').trim();

const sorgu = [];
let dil = 'tr';
let agent = '';
let hepsi = false;
const arg = process.argv.slice(2);
for (let i = 0; i < arg.length; i++) {
  if (arg[i] === '--dil') { const d = arg[++i]; dil = Object.hasOwn(M, d ?? '') ? d : 'tr'; }
  else if (arg[i] === '--agent') agent = arg[++i] ?? '';
  else if (arg[i] === '--hepsi') hepsi = true;
  else sorgu.push(arg[i]);
}
const T = M[dil];
const bitir = (metin, kod) => { console.error(temiz(metin)); process.exitCode = kod; };
const metin = (x, sinir = 2000) => typeof x === 'string' && x.length <= sinir;
const metinler = (x) => Array.isArray(x) && x.length <= 40 && x.every((y) => metin(y, 300));
const dilTam = (a) => a && ['ozet', 'ne', 'ornek', 'gerekenler'].every((k) => metin(a[k])) && metinler(a.zaman) && (a.uyari === undefined || metin(a.uyari));
// Kaynak bağlantısındaki tam commit; komut kütüphanede incelenen bu sürümü kurar.
const surum = (s) => { const on = `https://github.com/${s.depo}/tree/`; return s.github.startsWith(on) ? s.github.slice(on.length).match(/^[0-9a-f]{40}(?=\/|$)/)?.[0] : undefined; };
// Bozuk kayıt atlanır. Kurulum hedefi ile gösterilen kaynak aynı depo olmalıdır.
const GECERLI = (s) => s && metin(s.id, 64) && /^[a-z0-9][a-z0-9_-]*$/.test(s.id) && metin(s.depo, 140) && /^[A-Za-z0-9][\w.-]*\/[A-Za-z0-9_][\w.-]*$/.test(s.depo)
  && metin(s.github, 400) && surum(s) && /^[\w./:-]+$/.test(s.github) && metin(s.lisans, 60)
  && Number.isInteger(s.betik) && dilTam(s.tr) && dilTam(s.en) && (s.de === undefined || dilTam(s.de)) && metinler(s.arama) && (s.kategoriAdi === undefined || metinler(s.kategoriAdi));

async function calis() {
  if (agent && !AGENTLAR.includes(agent)) return bitir(`${T.agent}: ${temiz(agent)} (${AGENTLAR.join(', ')})`, 2);
  if (!hepsi && !sorgu.join(' ').trim()) return bitir(T.kullanim, 2);
  let liste;
  try {
    const y = await fetch(LISTE, { signal: AbortSignal.timeout(15000) });
    if (!y.ok) throw new Error(`HTTP ${y.status}`);
    const gelen = await y.text();
    if (gelen.length > 2e7) throw new Error('boyut');
    const kayitlar = JSON.parse(gelen);
    liste = Array.isArray(kayitlar) ? kayitlar.filter(GECERLI) : [];
  } catch (h) { return bitir(`${T.ag}: ${h.message}`, 1); }
  if (!liste.length) return bitir(T.bozuk, 1);
  if (hepsi) { for (const s of liste) console.log(`${s.id}: ${temiz((s[dil] ?? s.en).ozet)}`); return undefined; }

  const bulunan = ara(liste.map((s) => ({ id: s.id, m: sozcukDizini(s, s.kategoriAdi ?? []) })), sorgu.join(' ')) ?? [];
  if (!bulunan.length) { console.log(T.yok); return undefined; }
  console.log(bulunan.slice(0, 6).map((id) => {
    const s = liste.find((x) => x.id === id);
    const a = s[dil] ?? s.en;
    return [
      `## ${s.id}`, temiz(a.ozet), a.ne !== a.ozet && `${T.ne}: ${temiz(a.ne)}`, a.zaman.length > 0 && `${T.zaman}: ${a.zaman.map(temiz).join(' ')}`,
      a.gerekenler && `${T.gerek}: ${temiz(a.gerekenler)}`,
      s.betik > 0 && `${T.betik}: ${T.betikVar(s.betik)}`,
      a.uyari && `${T.uyari}: ${temiz(a.uyari)}`,
      `${T.lisans}: ${temiz(s.lisans)}`, `${T.sayfa}: ${SITE}${dil === 'tr' ? '' : `${dil}/`}s/${s.id}/`,
      `${T.kaynak}: ${s.github}`,
      `${T.kur}: npx skills add ${s.depo}@${surum(s)} --skill ${s.id === 'top-web-vulnerabilities' ? '"Top 100 Web Vulnerabilities Reference"' : s.id}${agent ? ` -a ${agent}` : ''}`,
    ].filter(Boolean).join('\n');
  }).join('\n\n'));
  return undefined;
}
await calis();
