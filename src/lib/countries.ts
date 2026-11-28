/**
 * Country names for the destinations of the Immigration globe (views/immigration/Explore.astro) and for the
 * Contact form's ?destination=<ISO> pre-fill (views/ContactPage.astro). Build time only.
 * Names: Intl.DisplayNames (CLDR) + a short override map for names that read awkwardly. Keep it short.
 */
import list from '../data/countries.json';
import type { Lang } from '../i18n';

const OVERRIDES: Record<string, { ar?: string; en?: string }> = {
  CD: { ar: 'الكونغو الديمقراطية', en: 'DR Congo' },
  CG: { ar: 'جمهورية الكونغو', en: 'Republic of the Congo' },
  HK: { ar: 'هونغ كونغ', en: 'Hong Kong' },
  MO: { ar: 'ماكاو', en: 'Macao' },
  MM: { ar: 'ميانمار', en: 'Myanmar' },
  PS: { ar: 'فلسطين', en: 'Palestine' },
  HU: { ar: 'المجر' },
  DK: { ar: 'الدنمارك' },
  TL: { ar: 'تيمور الشرقية' },
};
// Territories without residents or visitors: drawn on the globe, not offered as destinations.
const NOT_DESTINATIONS = new Set(['HM', 'GS', 'TF', 'UM', 'IO']);

const names = { ar: new Intl.DisplayNames(['ar'], { type: 'region' }), en: new Intl.DisplayNames(['en'], { type: 'region' }) };
export const countryName = (id: string, l: Lang) => OVERRIDES[id]?.[l] ?? names[l].of(id) ?? id;

/** ISO codes of every selectable destination */
export const DESTINATIONS: string[] = (list as [string, number, number][])
  .map(([id]) => id)
  .filter((id) => !NOT_DESTINATIONS.has(id));
