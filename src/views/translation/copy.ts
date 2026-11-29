/**
 * Certified Translation & Interpreting — the page copy, verbatim from docs/copy/translation.md (v2). Arabic is the
 * source; English is the faithful translation of the same file. No numbers, years, embassy names, certificates,
 * prices or turnaround promises. The decorative samples at the end (sheets, captions, term pairs, the words of the
 * ring) are ours and harmless: they illustrate, they claim nothing.
 */
import type { Lang } from '../../i18n';

type L = Record<Lang, string>;
const l = (ar: string, en: string): L => ({ ar, en });

export const NAME = l('الترجمة المعتمدة والفورية', 'Certified Translation & Interpreting');
export const SLOGAN = l('كل لغةٍ طريق.. ونحن نعرف الطريق.', 'Every language is a way. We know the way.');
export const SHORT = l(
  'ترجمة معتمدة للوثائق الرسمية والقانونية والتجارية، وترجمة فورية للمؤتمرات والاجتماعات، من العربية والإنجليزية وإليهما وإلى جميع اللغات.',
  'Certified translation of official, legal and commercial documents, and interpreting for conferences and meetings — from and into Arabic, English and all languages.',
);

// 1 · Hero
export const HERO = {
  lead: l(
    'الكلمة الصحيحة تفتح الأبواب: قبولًا جامعيًا، وتأشيرة، وعقدًا، وصفقة، وحكمًا عادلًا. في WaysZ ننقل كلماتك بين اللغات بدقة من يعرف أن حرفًا واحدًا قد يغيّر المعنى، وبأمانة من يعرف أن وثيقتك جزء من مستقبلك.',
    'The right word opens doors: a university offer, a visa, a contract, a deal, a fair ruling. At WaysZ we carry your words between languages with the precision of people who know a single letter can change the meaning — and with the care of people who know your document is part of your future.',
  ),
  request: l('اطلب ترجمة', 'Request a translation'),
  book: l('احجز مترجمًا فوريًا', 'Book an interpreter'),
};

// 2 · Two crafts, one standard
export const CRAFTS = {
  title: l('حرفتان.. ومعيار واحد', 'Two crafts, one standard'),
  items: [
    {
      key: 'certified',
      name: l('الترجمة المعتمدة', 'Certified translation'),
      text: l(
        'ترجمة رسمية لوثائقك الشخصية والقانونية والتجارية، عبر مكاتب ترجمة معتمدة لدى الجهات الرسمية والسفارات، جاهزة للتقديم حيث تحتاجها: سفارة، أو جامعة، أو محكمة، أو جهة حكومية.',
        'Official translation of your personal, legal and commercial documents, through translation offices accredited by official bodies and embassies — ready to submit wherever you need it: an embassy, a university, a court or a government authority.',
      ),
    },
    {
      key: 'interpreting',
      name: l('الترجمة الفورية', 'Interpreting'),
      text: l(
        'مترجمون فوريون ينقلون الصوت لحظة بلحظة في المؤتمرات والاجتماعات والمفاوضات والجلسات، فيُسمع كلامك بلغة الآخر كما قلته تمامًا.',
        'Interpreters who carry every voice as it speaks — at conferences, meetings, negotiations and hearings — so your words are heard in the other language exactly as you said them.',
      ),
    },
  ],
};

// 3 · Certified translation — what we translate
export const DOCS = {
  title: l('وثائق نعرف قيمتها', 'Documents we know the value of'),
  intro: l(
    'نترجم الوثائق التي تُبنى عليها القرارات المهمة، ونراعي في كل منها المصطلح الصحيح والشكل الذي تطلبه الجهة المستقبِلة.',
    'We translate the documents that important decisions rest on, using the right terminology and the format the receiving authority expects.',
  ),
  groups: [
    {
      key: 'official',
      name: l('الوثائق الرسمية والشخصية', 'Official & personal documents'),
      text: l(
        'شهادات الميلاد والزواج والطلاق، وصحيفة الحالة الجنائية، والمؤهلات وكشوف الدرجات، وجوازات السفر وبطاقات الهوية، والشهادات الطبية، والتوكيلات.',
        'Birth, marriage and divorce certificates, criminal record certificates, degrees and transcripts, passports and ID cards, medical certificates, and powers of attorney.',
      ),
    },
    {
      key: 'commercial',
      name: l('الوثائق التجارية والمالية', 'Commercial & financial documents'),
      text: l(
        'السجلات التجارية والبطاقات الضريبية، وكشوف الحسابات البنكية، والقوائم المالية، والفواتير، وعروض الأسعار والمناقصات.',
        'Commercial registers and tax cards, bank statements, financial statements, invoices, quotations and tenders.',
      ),
    },
    {
      key: 'legal',
      name: l('الوثائق القانونية', 'Legal documents'),
      text: l(
        'العقود ومذكرات التفاهم، وعقود التأسيس والأنظمة الأساسية للشركات، والأحكام والمستندات القضائية، وبراءات الاختراع والعلامات التجارية.',
        'Contracts and memoranda of understanding, articles of incorporation and company bylaws, judgments and court documents, patents and trademarks.',
      ),
    },
  ],
};

// 4 · Interpreting
export const VOICE = {
  title: l('حين يجب أن يُسمع صوتك', 'When your voice must be heard'),
  kinds: [
    {
      key: 'simultaneous',
      name: l('الترجمة الفورية (التزامنية)', 'Simultaneous interpreting'),
      text: l(
        'للمؤتمرات والقمم والمنتديات: يتحدث المتحدث، ويسمع الحضور الترجمة في اللحظة نفسها عبر السماعات، بالتنسيق مع فريق المعارض والمؤتمرات في WaysZ للأجهزة والكبائن.',
        'For conferences, summits and forums: the speaker speaks and the audience hears the interpretation at the same moment through headsets — coordinated with the WaysZ exhibitions & conferences team for booths and equipment.',
      ),
    },
    {
      key: 'consecutive',
      name: l('الترجمة التتابعية', 'Consecutive interpreting'),
      text: l(
        'للاجتماعات والمفاوضات والزيارات الرسمية: يتوقف المتحدث، فينقل المترجم كلامه بدقة ووضوح.',
        'For meetings, negotiations and official visits: the speaker pauses, and the interpreter renders the words with accuracy and clarity.',
      ),
    },
    {
      key: 'official',
      name: l('الترجمة أمام الجهات الرسمية', 'Interpreting before official bodies'),
      text: l(
        'مرافقتك في الجلسات والمقابلات والإجراءات الرسمية، لتفهم كل كلمة وتُفهَم كل كلمة تقولها.',
        'By your side in hearings, interviews and official procedures — so you understand every word, and every word you say is understood.',
      ),
    },
    {
      key: 'remote',
      name: l('الترجمة عن بُعد', 'Remote interpreting'),
      text: l(
        'للاجتماعات والفعاليات الافتراضية والهجينة، بالجودة نفسها أينما كان الحضور.',
        'For virtual and hybrid meetings and events, with the same quality wherever the participants are.',
      ),
    },
  ],
};

// 5 · Fields
export const FIELDS = {
  title: l('لكل مجال لغته', 'Every field has its own language'),
  intro: l(
    'المصطلح الدقيق لا يعرفه إلا من يعمل في المجال؛ لذلك يتولى كل نص مترجم متخصص في مجاله.',
    'The exact term is known only to those who work in the field — so every text goes to a translator who specializes in it.',
  ),
  // each field with a sample term pair (ours, decorative: [English, Arabic])
  items: [
    { name: l('القانونية', 'Legal'), pair: ['contract', 'عقد'] },
    { name: l('الطبية', 'Medical'), pair: ['diagnosis', 'تشخيص'] },
    { name: l('التجارية', 'Commercial'), pair: ['invoice', 'فاتورة'] },
    { name: l('المالية والمصرفية', 'Financial & banking'), pair: ['balance', 'رصيد'] },
    { name: l('الهندسية والتقنية', 'Engineering & technical'), pair: ['specification', 'مواصفات'] },
    { name: l('الأكاديمية والعلمية', 'Academic & scientific'), pair: ['transcript', 'كشف درجات'] },
    { name: l('الحكومية والدبلوماسية', 'Government & diplomatic'), pair: ['embassy', 'سفارة'] },
    { name: l('السياحية والفندقية', 'Tourism & hospitality'), pair: ['reservation', 'حجز'] },
    { name: l('المواقع والبرمجيات (التعريب)', 'Websites & software (localization)'), pair: ['settings', 'الإعدادات'] },
  ],
};

// 6 · Languages
export const LANGS = {
  title: l('العربية والإنجليزية.. وجميع اللغات', 'Arabic, English… and every language'),
  text: l(
    'من العربية والإنجليزية وإليهما، وإلى جميع اللغات: الفرنسية، والألمانية، والإيطالية، والإسبانية، والبرتغالية، والروسية، والتركية، والصينية، واليابانية، والكورية، والهندية، والفارسية، وغيرها. أخبرنا باللغة التي تحتاجها، وسنوفر لك مترجمها.',
    "From and into Arabic and English, and into every language: French, German, Italian, Spanish, Portuguese, Russian, Turkish, Chinese, Japanese, Korean, Hindi, Persian and more. Tell us the language you need, and we'll find its translator.",
  ),
  // the ring of tongues: the word "translation" in every listed language (lang = BCP 47), with the language's name
  ring: [
    { lang: 'ar', word: 'ترجمة', name: l('العربية', 'Arabic') },
    { lang: 'en', word: 'Translation', name: l('الإنجليزية', 'English') },
    { lang: 'fr', word: 'Traduction', name: l('الفرنسية', 'French') },
    { lang: 'de', word: 'Übersetzung', name: l('الألمانية', 'German') },
    { lang: 'it', word: 'Traduzione', name: l('الإيطالية', 'Italian') },
    { lang: 'es', word: 'Traducción', name: l('الإسبانية', 'Spanish') },
    { lang: 'pt', word: 'Tradução', name: l('البرتغالية', 'Portuguese') },
    { lang: 'ru', word: 'Перевод', name: l('الروسية', 'Russian') },
    { lang: 'tr', word: 'Çeviri', name: l('التركية', 'Turkish') },
    { lang: 'zh-Hans', word: '翻译', name: l('الصينية', 'Chinese') },
    { lang: 'ja', word: '翻訳', name: l('اليابانية', 'Japanese') },
    { lang: 'ko', word: '번역', name: l('الكورية', 'Korean') },
    { lang: 'hi', word: 'अनुवाद', name: l('الهندية', 'Hindi') },
    { lang: 'fa', word: 'ترجمه', name: l('الفارسية', 'Persian') },
  ],
  ringLabel: l('كلمة «ترجمة» بلغات مختلفة', 'The word “translation” in different languages'),
};

// 7 · More services
export const MORE = {
  title: l('خدمات أخرى', 'More services'),
  items: [
    {
      key: 'review',
      name: l('مراجعة الترجمات وتدقيقها', 'Review & proofreading'),
      text: l('مراجعة ترجمات جاهزة لغويًا ومصطلحيًا قبل اعتمادها أو نشرها.', 'Linguistic and terminology review of existing translations before they are certified or published.'),
    },
    {
      key: 'localize',
      name: l('تعريب المواقع والتطبيقات', 'Website & app localization'),
      text: l('نقل موقعك أو تطبيقك إلى لغة جديدة نصًا وثقافة، بالتعاون مع فريق البرمجيات في WaysZ.', 'Taking your website or app into a new language, in words and in culture — together with the WaysZ software team.'),
    },
    {
      key: 'subtitle',
      name: l('الترجمة المرئية والصوتية', 'Subtitling & transcription'),
      text: l('تفريغ التسجيلات وترجمة الفيديوهات وإعداد الترجمة المكتوبة على الشاشة.', 'Transcription of recordings, video translation and on-screen subtitles.'),
    },
  ],
};

// 8 · How we work
export const HOW = {
  title: l('من وثيقتك.. إلى ترجمتها المعتمدة', 'From your document to its certified translation'),
  steps: [
    {
      name: l('أرسل طلبك', 'Send your request'),
      text: l('أخبرنا بنوع الوثيقة واللغة والجهة التي ستقدمها إليها، أو بتفاصيل فعاليتك واجتماعك.', 'Tell us the type of document, the language and the authority you will submit it to — or the details of your event or meeting.'),
    },
    {
      name: l('عرض واضح', 'A clear offer'),
      text: l('نحدد لك التكلفة وموعد التسليم بوضوح قبل أن نبدأ، دون مفاجآت.', 'We give you the cost and the delivery date clearly before we start — no surprises.'),
    },
    {
      name: l('ترجمة ومراجعة', 'Translation & review'),
      text: l('يترجم النص مترجم متخصص، ثم يراجعه مراجع ثانٍ للتأكد من الدقة والمصطلحات والأسماء والأرقام.', 'A specialist translates the text, then a second reviewer checks accuracy, terminology, names and numbers.'),
    },
    {
      name: l('الاعتماد والتسليم', 'Certification & delivery'),
      text: l('نسلمك الترجمة معتمدة وجاهزة للتقديم، في الموعد المتفق عليه.', 'We deliver your translation certified and ready to submit, on the agreed date.'),
    },
  ],
};

// 9 · Why WaysZ
export const WHY = {
  title: l('لماذا تترجم مع WaysZ؟', 'Why translate with WaysZ?'),
  items: [
    {
      key: 'accuracy',
      name: l('الدقة قبل السرعة', 'Accuracy before speed'),
      text: l('نراجع كل اسم وتاريخ ورقم، لأن خطأً صغيرًا في وثيقة رسمية قد يكلّفك موعدًا أو طلبًا كاملًا.', 'We check every name, date and number — because a small error in an official document can cost you an appointment or a whole application.'),
    },
    {
      key: 'confidential',
      name: l('سرية تامة', 'Complete confidentiality'),
      text: l('وثائقك أمانة؛ لا يطّلع عليها إلا فريق العمل عليها، ولا تُشارك مع أي طرف آخر.', 'Your documents are a trust: only the team working on them sees them, and they are never shared with anyone else.'),
    },
    {
      key: 'deadlines',
      name: l('مواعيد نلتزم بها', 'Deadlines we keep'),
      text: l('نحدد موعد التسليم قبل البدء، ونلتزم به.', 'We set the delivery date before we start — and we keep it.'),
    },
    {
      key: 'roof',
      name: l('كل ما يحيط بالترجمة تحت سقف واحد', 'Everything around the translation, under one roof'),
      text: l(
        'ترجمتك جزء من طريق أكبر: تأشيرة مع WaysZ Visa، أو قضية مع فريقنا القانوني، أو مؤتمر مع فريق الفعاليات، أو دراسة بالخارج. ونحن نعرف الطريق كله.',
        'Your translation is part of a bigger journey: a visa with WaysZ Visa, a case with our legal team, a conference with our events team, or study abroad. And we know the whole way.',
      ),
    },
  ],
};

// 10 · FAQ
export const FAQ = {
  items: [
    {
      q: l('هل تقبل السفارات والجهات الرسمية ترجماتكم؟', 'Do embassies and official bodies accept your translations?'),
      a: l(
        'نعمل عبر مكاتب ترجمة معتمدة لدى الجهات الرسمية والسفارات. ولأن متطلبات كل جهة تختلف، نؤكد معك قبل البدء ما تطلبه الجهة التي ستقدم إليها.',
        "We work through translation offices accredited by official bodies and embassies. Because each authority's requirements differ, we confirm with you before we start what the authority you're submitting to asks for.",
      ),
    },
    {
      q: l('كم تستغرق الترجمة؟', 'How long does a translation take?'),
      a: l('يعتمد ذلك على حجم الوثيقة ولغتها، ونحدد لك موعد التسليم بوضوح قبل البدء.', 'It depends on the size of the document and its language — we give you a clear delivery date before we start.'),
    },
    {
      q: l('هل يمكنني إرسال وثائقي دون الحضور؟', 'Can I send my documents without coming in?'),
      a: l(
        'نعم. تواصل معنا أولًا، وسيوضح لك الفريق الطريقة الآمنة لإرسال الوثائق. يُرجى عدم إرسالها عبر نموذج التواصل.',
        "Yes. Contact us first and the team will explain the safe way to send your documents. Please don't send them through the contact form.",
      ),
    },
    {
      q: l('هل توفرون مترجمين فوريين للمؤتمرات والاجتماعات؟', 'Do you provide interpreters for conferences and meetings?'),
      a: l(
        'نعم، ترجمة فورية وتتابعية، حضوريًا أو عن بُعد، مع الأجهزة والكبائن بالتنسيق مع فريق المعارض والمؤتمرات.',
        'Yes — simultaneous and consecutive, on site or remote, with booths and equipment coordinated by our exhibitions & conferences team.',
      ),
    },
    {
      q: l('ما اللغات المتاحة؟', 'Which languages are available?'),
      a: l('العربية والإنجليزية وجميع اللغات. أخبرنا باللغة التي تحتاجها.', 'Arabic, English and every language. Tell us the language you need.'),
    },
  ],
};

// 11 · Call
export const CALL = {
  title: l('كلماتك تستحق من يفهمها', 'Your words deserve to be understood'),
  text: l(
    'أرسل لنا تفاصيل وثيقتك أو فعاليتك، وسنعود إليك بعرض واضح وموعد محدد.',
    "Send us the details of your document or your event, and we'll come back with a clear offer and a set date.",
  ),
  request: l('اطلب ترجمة', 'Request a translation'),
  email: l('تواصل عبر البريد', 'Email us'),
};

/**
 * Decorative samples (ours): the sheets of part 3 — an Arabic layout whose rows turn into English under the scan
 * light. `mark` tokens are names / numbers that get the "checked" highlight. Fictional names; no real record.
 */
export const SHEETS: Record<'official' | 'commercial' | 'legal', { head: [string, string]; rows: [string, string, boolean?][] }> = {
  official: {
    head: ['شهادة', 'Certificate'],
    rows: [
      ['الاسم: {سارة محمود}', 'Name: {Sara Mahmoud}'],
      ['تاريخ الميلاد: {١٢ / ٠٣ / ١٩٩٨}', 'Date of birth: {12 / 03 / 1998}'],
      ['جهة الإصدار: مكتب السجل المدني', 'Issued by: Civil Registry Office'],
      ['رقم القيد: {٤٠٢٧}', 'Entry no.: {4027}'],
    ],
  },
  commercial: {
    head: ['فاتورة', 'Invoice'],
    rows: [
      ['العميل: {شركة النور للتجارة}', 'Client: {Al Nour Trading Co.}'],
      ['البند: توريد معدات مكتبية', 'Item: supply of office equipment'],
      ['الكمية: {٢٤}', 'Quantity: {24}'],
      ['الإجمالي: {١٨٬٤٠٠}', 'Total: {18,400}'],
    ],
  },
  legal: {
    head: ['عقد', 'Contract'],
    rows: [
      ['الطرف الأول: {أحمد سامي}', 'First party: {Ahmed Samy}'],
      ['الطرف الثاني: {ليلى حسن}', 'Second party: {Laila Hassan}'],
      ['موضوع العقد: إيجار وحدة سكنية', 'Subject: lease of a residential unit'],
      ['المدة: {١٢} شهرًا', 'Term: {12} months'],
    ],
  },
};
export const SEAL = l('معتمد', 'Certified');

/** Part 4: one sentence spoken in Arabic and heard in English (ours) — whole words only for the Arabic. */
export const CAPTION = {
  ar: ['أهلًا', 'بكم', 'في', 'افتتاح', 'المؤتمر'],
  en: ['Welcome', 'to', 'the', 'opening', 'of', 'the', 'conference'],
};
export const VOICE_LABELS = {
  speaker: l('المتحدث', 'Speaker'),
  interpreter: l('المترجم', 'Interpreter'),
  channel: l('القناة', 'Channel'),
};

/** Part 9: a name and a date under the magnifier (ours). */
export const LENS = { name: ['سارة محمود', 'Sara Mahmoud'], date: ['١٢ / ٠٣ / ١٩٩٨', '12 / 03 / 1998'] };
