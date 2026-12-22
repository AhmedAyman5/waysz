import type { Lang } from '../../i18n';

/** The contact call (brief §1.6; Arabic is the source) — Cta.astro (runway) and Home's six doors say the same words. */
export const CALL: Record<Lang, { title: string; text: string }> = {
  ar: { title: 'لديك استفسار أو تحتاج إلى استشارة؟', text: 'فريقنا جاهز للاستماع إليك ومساعدتك في تحديد خطوتك التالية.' },
  en: { title: 'Have a question or need a consultation?', text: 'Our team is ready to listen and help you decide your next step.' },
};
