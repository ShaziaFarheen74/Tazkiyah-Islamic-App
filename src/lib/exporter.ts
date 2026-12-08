import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import type { Entry } from '@/store/types';
import { snapshot } from '@/store/useStore';
import { isRTL, t } from '../i18n';
import { fmtFull } from './dates';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function entryText(e: Entry): string {
  const lines = [`${fmtFull(e.date)} — ${e.title}`, ''];
  if (e.body) lines.push(e.body, '');
  for (const qa of e.qa) { if (!qa.chip && !qa.text) continue; lines.push(t(qa.q)); if (qa.chip) lines.push(`  ${t(qa.chip)}`); if (qa.text) lines.push(`  ${qa.text}`); lines.push(''); }
  if (e.intention) lines.push(t('Intention for the next day: {text}', { text: e.intention }), '');
  return lines.join('\n');
}

export function journalAsText(): string {
  const d = snapshot();
  const out = [t('RAH-E-TAZKIYAH — MY JOURNAL'), t('Exported {date}', { date: new Date().toDateString() }), '', '========================================', ''];
  for (const e of d.entries) out.push(entryText(e), '----------------------------------------', '');
  const heart = Object.entries(d.heart).filter(([, v]) => v.length);
  if (heart.length) { out.push(t('BETWEEN ME & ALLAH'), ''); for (const [, notes] of heart) for (const n of notes) out.push(`${n.date}: ${n.text}`, ''); }
  if (d.duas.length) { out.push(t('MY DUʿĀʾS'), ''); for (const x of d.duas) out.push(`${x.title} (${x.cat})`, x.text, ''); }
  if (d.verses.length) { out.push(t('VERSES I’M CARRYING'), ''); for (const v of d.verses) out.push(v.ref, v.text, t('What I learned: {text}', { text: v.lesson }), t('How I’ll apply it: {text}', { text: v.apply }), ''); }
  return out.join('\n');
}

export function journalAsHtml(): string {
  const d = snapshot();
  const entries = d.entries.map(e => `
    <article>
      <div class="over">${e.type === 'muhasaba' ? t('Muhasaba') : t('Note')}</div>
      <h2>${esc(fmtFull(e.date))}</h2><div class="sub">${esc(e.title)}</div>
      ${e.body ? `<p class="w">${esc(e.body).replace(/\n/g, '<br>')}</p>` : ''}
      ${e.qa.filter(q => q.chip || q.text).map(q => `<div class="q">${esc(t(q.q))}</div>${q.chip ? `<span class="chip">${esc(t(q.chip))}</span>` : ''}${q.text ? `<p class="w">${esc(q.text)}</p>` : ''}`).join('')}
      ${e.intention ? `<div class="int"><div class="over">${esc(t('Intention for the next day'))}</div><p class="w">${esc(e.intention)}</p></div>` : ''}
    </article>`).join('');
  return `<!doctype html><html${isRTL() ? ' lang="ur" dir="rtl"' : ''}><head><meta charset="utf-8"><title>${esc(t('Rah-e-Tazkiyah — My journal'))}</title><style>
    @page{margin:22mm 18mm} body{font-family:Georgia,'Times New Roman',serif;color:#252923;line-height:1.55}
    h1{font-weight:400;font-size:34px;margin:0} h2{font-weight:400;font-size:22px;margin:2px 0 0}
    .sub{font-style:italic;color:#565B51;margin-bottom:12px} .over{font:600 10px/1.4 Helvetica,Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#86683A}
    article{padding:22px 0;border-bottom:1px solid #E9E2D4;page-break-inside:avoid} .q{font-size:17px;margin-top:14px}
    .chip{display:inline-block;font:500 11px Helvetica,Arial,sans-serif;background:#E4EBE0;color:#173D32;border-radius:99px;padding:2px 9px;margin:4px 0}
    .w{margin:4px 0 0;font-size:15px} .int{background:#F2EEE4;border-radius:10px;padding:12px 14px;margin-top:16px} footer{margin-top:28px;font:11px Helvetica,Arial,sans-serif;color:#6A6F64}
  </style></head><body><div class="over">${esc(t('My journal'))}</div><h1>${esc(t('Rah-e-Tazkiyah'))}</h1><p class="sub">${esc(t('Exported {date}', { date: new Date().toDateString() }))} · ${esc(t('{n} entries', { n: d.entries.length }))}</p>${entries}<footer>${esc(t('Private — written by you, for you.'))}</footer></body></html>`;
}

export async function exportText(): Promise<void> {
  const text = journalAsText();
  if (Platform.OS === 'web') { downloadWeb(text, 'rah-e-tazkiyah-journal.txt', 'text/plain'); return; }
  const file = new File(Paths.cache, 'rah-e-tazkiyah-journal.txt');
  if (file.exists) file.delete();
  file.create(); file.write(text);
  await Sharing.shareAsync(file.uri, { mimeType: 'text/plain', dialogTitle: t('Export your journal') });
}

export async function exportPdf(): Promise<void> {
  const html = journalAsHtml();
  if (Platform.OS === 'web') { const w = globalThis.open?.('', '_blank'); if (w) { w.document.write(html); w.document.close(); w.focus(); w.print(); } return; }
  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: t('Export your journal') });
}

function downloadWeb(content: string, name: string, mime: string) {
  const g: any = globalThis;
  const url = g.URL.createObjectURL(new g.Blob([content], { type: mime }));
  const a = g.document.createElement('a'); a.href = url; a.download = name; a.click(); g.URL.revokeObjectURL(url);
}
