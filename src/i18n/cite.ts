/**
 * A source line ("Ṣaḥīḥ al-Bukhārī 6307 · Ṣaḥīḥ Muslim 2702") in the current language:
 * book names, sūrah names and grades are translated; numbers stay exactly as they are.
 * Use it wherever a citation is shown:  <T>{citeText(d.cite)}</T>
 */
import { getLang, t } from './index';

export function citeText(cite: string): string {
  if (getLang() === 'en' || !cite) return cite;
  return t(cite);
}
