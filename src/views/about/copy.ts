/**
 * About page copy (brief §4 + the client's new material). APPROVED by the client: docs/copy/about-contact.md.
 * Use it verbatim — do not add claims. Arabic is the source; English is the approved translation.
 */
import type { Lang } from '../../i18n';
import type { Area } from '../../data/services';

type AreaItem = { key: Area | 'hotels'; name: string; text: string };

export type AboutCopy = {
  hero: { title: string; lead: string; from: string; to: string };
  story: { title: string; paragraphs: string[]; closing: string; approach: string };
  vision: { title: string; text: string };
  mission: { title: string; text: string };
  values: { title: string; items: [string, string][] };
  areas: { title: string; items: AreaItem[] };
  hotels: { title: string; text: string; button: string; more: string };
  leader: {
    title: string; name: string; role: string; lead: string; bio: string[]; alt: string;
  };
  moments: { title: string; heading: string; paragraphs: string[] };
  visa: { title: string; text: string; button: string };
  call: { title: string; text: string; contact: string; services: string };
};

export const ABOUT: Record<Lang, AboutCopy> = {
  ar: {
    hero: {
      title: 'كل الطرق.. من الألف إلى الياء',
      lead: 'WaysZ مؤسسة متعددة الخدمات، وُلدت من قناعة بسيطة: أن من يحمل طموحًا يتجاوز الحدود يستحق جهةً واحدة يثق بها، تفهم طريقه كاملًا، وترافقه فيه حتى النهاية.',
      from: 'أ',
      to: 'ي',
    },
    story: {
      title: 'حكايتنا',
      paragraphs: [
        'خلف كل طلب يصلنا قصة. طالب يحلم بجامعة في قارة أخرى، وأسرة تبحث عن بداية جديدة، ومستثمر يخطط لإقامة أو جنسية تفتح أمامه أبوابًا أوسع، وشركة تستعد لتقف بين الكبار في معرض دولي، وصاحب حق ينتظر من يسمعه قبل أن يدافع عنه.',
        'لم نؤمن يومًا بأن هذه القصص يجب أن تتوزع على عشرات المكاتب والجهات. لذلك جمعنا تحت اسم واحد خبرات القانون، والهجرة والدراسة والتأشيرات، وتنظيم المعارض والمؤتمرات الدولية، وحلول البرمجيات والتقنية، وإدارة وتشغيل الفنادق؛ لتجد كل ما تحتاجه في مكان واحد، بلغة واحدة، وثقة واحدة.',
        'واسمنا يحكي فلسفتنا: Ways لأن لكل عميل طريقه الذي يشبهه، وZ لأننا لا نتركه في منتصف الطريق؛ نبدأ معه من الحرف الأول، ونبقى معه حتى آخر حرف.',
      ],
      closing: 'لسنا معاملة عابرة في طريقك.. نحن شريك فيه.',
      approach: 'ويجمع بين مجالاتنا نهج واحد: نفهم احتياجك جيدًا، ونقدم لك حلولًا واضحة، ونتواصل معك بشفافية في كل مرحلة؛ فعلاقتنا بعملائنا شراكة طويلة نكسب فيها الثقة خطوة بخطوة.',
    },
    vision: {
      title: 'رؤيتنا',
      text: 'أن تكون WaysZ الوجهة الأولى التي يثق بها الأفراد والشركات والجهات للوصول إلى خدمات قانونية ودولية وتقنية وفندقية موثوقة، عبر تجربة واحدة سهلة وواضحة.',
    },
    mission: {
      title: 'رسالتنا',
      text: 'أن نقدم خدمات متخصصة بجودة عالية وشفافية كاملة، تختصر على عملائنا الوقت والجهد، وترافقهم خطوة بخطوة حتى يبلغوا أهدافهم.',
    },
    values: {
      title: 'قيمنا',
      items: [
        ['الثقة', 'نعد بما نستطيع، ونفي بما نعد.'],
        ['الاحترافية', 'معايير مهنية واضحة في كل خدمة، مهما كان حجمها.'],
        ['الوضوح', 'نشرح الخطوات والمتطلبات والحدود ببساطة، قبل أن نبدأ.'],
        ['السرية', 'تفاصيل طلبك أمانة، نحفظها بأعلى درجات المسؤولية.'],
        ['سهولة الوصول', 'الوصول إلينا سهل، وردّنا لا يتأخر.'],
        ['الالتزام', 'نتابع طلبك حتى النهاية، ونحترم كل موعد.'],
      ],
    },
    areas: {
      title: 'مجالات عملنا',
      items: [
        { key: 'legal', name: 'الخدمات القانونية', text: 'استشارات وتمثيل قانوني في القضايا الجنائية والمدنية وقضايا الأسرة والشركات والهجرة والجنسية، عبر عشرة أقسام متخصصة.' },
        { key: 'travel', name: 'الهجرة والدراسة والتأشيرات', text: 'استشارات الهجرة والإقامة والجنسية، والدراسة بالخارج، والتأشيرات، والترجمة المعتمدة، واستشارات السفارات.' },
        { key: 'events', name: 'المعارض والمؤتمرات الدولية', text: 'تنظيم المؤتمرات والمعارض، وتجهيز الأجنحة، واستقبال الوفود، والترجمة الفورية، وإدارة الحضور.' },
        { key: 'software', name: 'البرمجيات والتقنية', text: 'تصميم وتطوير المواقع، والأنظمة المخصصة، والتحول الرقمي، والاستشارات التقنية.' },
        { key: 'hotels', name: 'إدارة وتشغيل الفنادق', text: 'إدارة وتشغيل الفنادق والشقق الفندقية والقرى السياحية، لملّاك المنشآت والمستثمرين في قطاع الضيافة.' },
      ],
    },
    hotels: {
      title: 'إدارة وتشغيل الفنادق',
      text: 'تمتد أنشطة WaysZ إلى قطاع الضيافة، إذ نتولى إدارة وتشغيل الفنادق والشقق الفندقية والقرى السياحية. نؤمن بأن الفندق الناجح ليس مبنى جميلًا فحسب، بل تجربة ضيف تُدار بعناية، وفريق يعمل بانضباط، واستثمار يُصان وتنمو قيمته عامًا بعد عام. ونرحّب بطلبات التعاون من ملّاك المنشآت الفندقية والمستثمرين في قطاع الضيافة.',
      button: 'ناقش مشروعك الفندقي معنا',
      more: 'تعرّف على إدارة الفنادق في WaysZ',
    },
    leader: {
      title: 'القيادة',
      name: 'زياد الهواري',
      role: 'المؤسس والمدير التنفيذي',
      lead: 'من دراسة القانون إلى ملفات الهجرة الدولية، تشكّلت الرؤية التي قامت عليها WaysZ.',
      bio: [
        'تخرّج زياد الهواري في كلية الحقوق بجامعة المنصورة، وحصل على درجة الماجستير في القانون الدولي. وتشمل مسيرته المهنية العمل على ملفات الهجرة والإقامة والجنسية، وأدوارًا استشارية لدى عدد من الجهات، من بينها عمله مستشارًا أمنيًا لدى إحدى السفارات، كما عمل محاميًا متطوعًا في ملفات اللجوء ضمن أنشطة مرتبطة بالأمم المتحدة.',
        'وشارك في أنشطة إعداد القيادات بالمعهد الأمني التابع لوزارة الداخلية، وفي برامج إعداد القيادات وإدارة الأزمات بالتعاون مع مركز القاهرة لتنمية الموارد البشرية بمحافظة القاهرة، إلى جانب برنامج في الأمن السيبراني لدى البورد الأمريكي للجودة والعلوم والتكنولوجيا (ABQST).',
      ],
      alt: 'زياد الهواري، المؤسس والمدير التنفيذي لـ WaysZ',
    },
    moments: {
      title: 'من حضورنا',
      heading: 'WaysZ في المهرجان العالمي لريادة الأعمال بالقاهرة',
      paragraphs: [
        'شاركت WaysZ في المهرجان العالمي لريادة الأعمال (Global Entrepreneurship Festival) بالقاهرة، ومثّلها في الفعالية مؤسسها ومديرها التنفيذي زياد الهواري. وتأتي المشاركة ضمن اهتمامنا بالتواصل مع مجتمع ريادة الأعمال، والتعرّف عن قرب على احتياجات الشركات المصرية في التنقّل الدولي: من التخطيط لزيارات العمل وحضور المعارض التجارية خارج مصر، إلى دراسة خيارات الإقامة التي تناسب خططها.',
        'ومن هنا نطوّر خدمات تنسيق مشاركات المعارض ودعم الوفود، بدءًا من اختيار الفعالية المناسبة لهدف الشركة، مرورًا بإعداد برنامج الزيارة، وصولًا إلى متابعة الفرص بعد العودة.',
      ],
    },
    visa: {
      title: 'WaysZ وWaysZ Visa',
      text: 'WaysZ Visa منصة متخصصة تابعة لـ WaysZ، تركز بالكامل على استشارات التأشيرات والإرشاد في إجراءاتها. وبينما يعرض موقعنا الرئيسي خدماتنا المتنوعة، تقدم WaysZ Visa تجربة مخصصة لمن يخطط للسفر أو الدراسة أو الهجرة، وتستند إلى خبرات فريق WaysZ في الترجمة المعتمدة واستشارات السفارات والاستشارات القانونية، كما تدعم المشاركين الدوليين في المعارض والمؤتمرات التي ننظمها.',
      button: 'زيارة WaysZ Visa',
    },
    call: {
      title: 'لنبدأ معًا',
      text: 'أخبرنا بما تحتاجه، وسنرشدك إلى الخدمة والفريق المناسبين.',
      contact: 'تواصل معنا',
      services: 'استعرض خدماتنا',
    },
  },
  en: {
    hero: {
      title: 'Every way, from A to Z.',
      lead: 'WaysZ is a multi-service firm born of a simple conviction: anyone whose ambition reaches beyond borders deserves one party they can trust — one that understands their whole way and walks it with them to the end.',
      from: 'A',
      to: 'Z',
    },
    story: {
      title: 'Our story',
      paragraphs: [
        'Behind every request we receive, there is a story. A student dreaming of a university on another continent. A family looking for a new beginning. An investor planning a residency or a citizenship that opens wider doors. A company getting ready to stand among the leaders at an international exhibition. Someone with a right to defend, waiting to be heard before being represented.',
        'We never believed these stories should be scattered across dozens of offices. So we brought together, under one name, expertise in law, immigration, study and visas, international exhibitions and conferences, software and technology, and hotel management and operation — so you find everything you need in one place, in one language, with one trust.',
        'Our name tells our philosophy: Ways, because every client has a way of their own; and Z, because we never leave anyone halfway. We start with you at the very first letter, and we stay until the last.',
      ],
      closing: 'We are not a passing transaction on your way. We are a partner in it.',
      approach: 'One approach connects all our areas: we understand your need well, offer you clear solutions, and keep you openly informed at every stage — because our relationship with our clients is a long partnership in which we earn trust step by step.',
    },
    vision: {
      title: 'Our vision',
      text: 'For WaysZ to be the first destination that individuals, companies and institutions trust for reliable legal, international, technology and hospitality services — through one experience that is simple and clear.',
    },
    mission: {
      title: 'Our mission',
      text: 'To deliver specialized services with high quality and full transparency, saving our clients time and effort and walking with them step by step until they reach their goals.',
    },
    values: {
      title: 'Our values',
      items: [
        ['Trust', 'We promise what we can, and keep what we promise.'],
        ['Professionalism', 'Clear professional standards in every service, whatever its size.'],
        ['Clarity', 'We explain the steps, the requirements and the limits simply, before we begin.'],
        ['Confidentiality', 'The details of your request are a trust we keep with the highest responsibility.'],
        ['Accessibility', 'Reaching us is easy, and our reply never keeps you waiting.'],
        ['Commitment', 'We follow your request to the end, and we honor every deadline.'],
      ],
    },
    areas: {
      title: 'What we do',
      items: [
        { key: 'legal', name: 'Legal Services', text: 'Legal advice and representation in criminal, civil, family, corporate, immigration and nationality matters, across ten specialized departments.' },
        { key: 'travel', name: 'Immigration, Study & Visas', text: 'Immigration, residency and citizenship consultations, study abroad, visas, certified translation and embassy consultations.' },
        { key: 'events', name: 'International Exhibitions & Conferences', text: 'Organizing conferences and exhibitions, building stands, welcoming delegations, simultaneous interpretation and attendance management.' },
        { key: 'software', name: 'Software & Technology', text: 'Website design and development, custom systems, digital transformation and technology consulting.' },
        { key: 'hotels', name: 'Hotel Management & Operation', text: 'Managing and operating hotels, serviced apartments and tourist resorts, for property owners and investors in hospitality.' },
      ],
    },
    hotels: {
      title: 'Hotel Management & Operation',
      text: 'WaysZ’s activities extend into hospitality: we manage and operate hotels, serviced apartments and tourist resorts. We believe a successful hotel is more than a beautiful building — it is a guest experience run with care, a team that works with discipline, and an investment that is protected and grows in value year after year. We welcome cooperation requests from hotel owners and investors in the hospitality sector.',
      button: 'Discuss your hotel project with us',
      more: 'Explore hotel management at WaysZ',
    },
    leader: {
      title: 'Leadership',
      name: 'Ziad El Hawary',
      role: 'Founder & Chief Executive Officer',
      lead: 'From the study of law to international immigration files — the vision WaysZ was built on took shape.',
      bio: [
        'Ziad El Hawary graduated from the Faculty of Law at Mansoura University and holds a master’s degree in international law. His career spans immigration, residency and citizenship files, and advisory roles with a number of organizations — among them serving as a security advisor at an embassy. He has also worked as a volunteer lawyer on asylum cases within United Nations–related activities.',
        'He took part in leadership-development activities at the Security Institute of the Ministry of Interior, in leadership and crisis-management programs in cooperation with the Cairo Center for Human Resources Development in Cairo Governorate, and in a cybersecurity program with the American Board of Quality, Science and Technology (ABQST).',
      ],
      alt: 'Ziad El Hawary, Founder & CEO of WaysZ',
    },
    moments: {
      title: 'Where we’ve been',
      heading: 'WaysZ at the Global Entrepreneurship Festival in Cairo',
      paragraphs: [
        'WaysZ took part in the Global Entrepreneurship Festival in Cairo, represented by its founder and CEO, Ziad El Hawary. The participation reflects our commitment to staying close to the entrepreneurship community and understanding, first-hand, what Egyptian companies need to move internationally — from planning business trips and attending trade exhibitions abroad to exploring the residency options that fit their plans.',
        'It is also what drives the exhibition-participation and delegation-support services we are developing: from choosing the event that fits a company’s goal, through preparing the visit programme, to following up on the opportunities after the return.',
      ],
    },
    visa: {
      title: 'WaysZ and WaysZ Visa',
      text: 'WaysZ Visa is a specialized platform of WaysZ, fully focused on visa consultations and guidance through visa procedures. While our main site presents our full range of services, WaysZ Visa offers a dedicated experience for anyone planning to travel, study or immigrate — drawing on the WaysZ team’s expertise in certified translation, embassy consultations and legal advice, and supporting the international participants of the exhibitions and conferences we organize.',
      button: 'Visit WaysZ Visa',
    },
    call: {
      title: 'Let’s begin together',
      text: 'Tell us what you need, and we’ll guide you to the right service and the right team.',
      contact: 'Contact us',
      services: 'Explore our services',
    },
  },
};
