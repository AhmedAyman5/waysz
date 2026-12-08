/**
 * Software page — the copy of the two sections added after the services: «حلول الذكاء الاصطناعي» (views/software/Ai.astro)
 * and «تطبيقات الموبايل» (views/software/Mobile.astro). Arabic is the source; English is a faithful translation.
 * No numbers, clients, partners, portfolio or promises. The sample chat of the AI section is ours and decorative
 * (aria-hidden): it illustrates an assistant answering in both languages, it claims nothing.
 * Platform names (iOS, Android, App Store, Google Play, WhatsApp) are text only — no logo, no brand shape anywhere.
 */
import type { Lang } from '../../i18n';

type L = Record<Lang, string>;
const l = (ar: string, en: string): L => ({ ar, en });

export interface SectionService { name: L; text: L }

export const AI = {
  title: l('حلول الذكاء الاصطناعي', 'AI Solutions'),
  intro: l(
    'نضع الذكاء الاصطناعي في خدمة عملك: مساعدون يتحدثون مع عملائك، وأنظمة تُنجز المهام المتكررة عنك، وبيانات تتحول إلى قرارات أوضح.',
    'We put artificial intelligence to work for your business: assistants that talk with your customers, systems that take repetitive tasks off your hands, and data that turns into clearer decisions.',
  ),
  services: [
    {
      name: l('روبوتات المحادثة والمساعدات الذكية', 'AI chatbots & virtual assistants'),
      text: l(
        'مساعد ذكي يردّ على عملائك بالعربية والإنجليزية، على موقعك أو عبر واتساب أو داخل تطبيقك.',
        'A smart assistant that answers your customers in Arabic and English — on your website, on WhatsApp or inside your app.',
      ),
    },
    {
      name: l('أتمتة العمليات بالذكاء الاصطناعي', 'AI process automation'),
      text: l(
        'نحوّل المهام اليدوية المتكررة إلى خطوات تُنجَز تلقائيًا، ليتفرغ فريقك لما هو أهم.',
        'We turn repetitive manual tasks into steps that run on their own, so your team can focus on what matters most.',
      ),
    },
    {
      name: l('الذكاء الاصطناعي للمستندات', 'Document AI'),
      text: l(
        'قراءة مستنداتك واستخراج بياناتها وتنظيمها تلقائيًا، بدلًا من إدخالها يدويًا.',
        'Reading your documents, extracting their data and organizing it automatically, instead of typing it in by hand.',
      ),
    },
    {
      name: l('تحليل البيانات ولوحات المعلومات الذكية', 'Data analysis & smart dashboards'),
      text: l(
        'لوحات واضحة تكشف ما تقوله بياناتك، وتوقعات تساعدك على التخطيط بثقة.',
        'Clear dashboards that show what your data is telling you, with forecasts that help you plan with confidence.',
      ),
    },
    {
      name: l('دمج الذكاء الاصطناعي في أنظمتك الحالية', 'Integrating AI into your existing systems'),
      text: l(
        'نضيف قدرات الذكاء الاصطناعي إلى أنظمتك ومواقعك القائمة، دون أن تبدأ من الصفر.',
        'We add AI capabilities to the systems and websites you already have, without starting from scratch.',
      ),
    },
  ] as SectionService[],
  cta: l('ابدأ مشروعك في الذكاء الاصطناعي', 'Start your AI project'),
  /** the sample chat the hologram types (decorative): a question and its answer in Arabic, then in English */
  chat: [
    { who: 'you', lang: 'ar', text: 'هل يمكنني الحجز غدًا؟' },
    { who: 'bot', lang: 'ar', text: 'بالتأكيد! اختر الوقت المناسب لك وسأؤكد حجزك.' },
    { who: 'you', lang: 'en', text: 'Can I book for tomorrow?' },
    { who: 'bot', lang: 'en', text: 'Of course! Pick a time and I’ll confirm it.' },
  ] as { who: 'you' | 'bot'; lang: Lang; text: string }[],
};

export const MOBILE = {
  title: l('تطبيقات الموبايل', 'Mobile Apps'),
  intro: l(
    'نصمّم تطبيقك ونبنيه وننشره، ثم نبقى معه بعد الإطلاق: تجربة سلسة لعملائك، وأدوات واضحة لفريقك.',
    'We design, build and publish your app, then stay with it after launch: a smooth experience for your customers and clear tools for your team.',
  ),
  services: [
    {
      name: l('تطبيقات iOS وأندرويد', 'iOS & Android apps'),
      text: l(
        'تطبيقات سريعة ومستقرة لنظامي iOS وأندرويد، بتجربة متقنة على كل جهاز.',
        'Fast, stable apps for iOS and Android, with a polished experience on every device.',
      ),
    },
    {
      name: l('تصميم واجهات وتجربة المستخدم (UI / UX)', 'UI / UX design for apps'),
      text: l(
        'واجهات أنيقة ورحلة استخدام بسيطة، تجعل كل خطوة في تطبيقك واضحة وسهلة.',
        'Elegant interfaces and a simple user journey that make every step in your app clear and easy.',
      ),
    },
    {
      name: l('الأنظمة الخلفية وواجهات API ولوحات التحكم', 'Backend, APIs & admin dashboards'),
      text: l(
        'الأساس الذي يعمل خلف تطبيقك: خوادم وواجهات برمجية، ولوحة تحكم تدير منها المحتوى والطلبات والمستخدمين.',
        'The foundation behind your app: servers and APIs, plus an admin dashboard to manage your content, orders and users.',
      ),
    },
    {
      name: l('النشر على App Store وGoogle Play', 'Publishing on the App Store & Google Play'),
      text: l(
        'نجهّز تطبيقك وننشره على المتجرين، ونتابع المراجعة حتى يصل إلى مستخدميك.',
        'We prepare your app, publish it on both stores and follow the review until it reaches your users.',
      ),
    },
    {
      name: l('الدعم والتحديثات والصيانة', 'Support, updates & maintenance'),
      text: l(
        'تحديثات منتظمة وإصلاحات سريعة ومتابعة مستمرة، ليبقى تطبيقك آمنًا ومتوافقًا مع كل إصدار جديد.',
        'Regular updates, quick fixes and ongoing care, so your app stays secure and compatible with every new version.',
      ),
    },
  ] as SectionService[],
  cta: l('ابدأ تطبيقك معنا', 'Start your app with us'),
};

/** Latin names inside Arabic text (iOS, API, App Store, Google Play, UI / UX) get a <bdi> so they never reorder */
export const isolateLatin = (text: string, lang: Lang) =>
  lang === 'ar' ? text.replace(/([A-Za-z][A-Za-z ./]*[A-Za-z])/g, (m) => `<bdi>${m.replace(/ /g, '\u00a0')}</bdi>`) : text;   // a name never breaks across lines
