/**
 * Hotel Management & Operation — the page copy, verbatim from docs/copy/hotels.md (v1, approved by the client).
 * Arabic is the source; English is the faithful translation of the same file. Audience: hotel OWNERS and INVESTORS.
 * No numbers, years, hotel names, clients, partners, awards, star ratings, room counts or occupancy / return figures —
 * not in the text and not in any visual (the report labels of section 8 are words only).
 */
import type { Lang } from '../../i18n';

type L = Record<Lang, string>;
const l = (ar: string, en: string): L => ({ ar, en });

export const NAME = l('إدارة وتشغيل الفنادق', 'Hotel Management & Operation');
export const SLOGAN = l('من المفتاح الأول.. إلى آخر ضيف.', 'From the first key to the last guest.');
export const DISCUSS = l('ناقش مشروعك الفندقي معنا', 'Discuss your hotel project with us');

// 1 · Hero
export const HERO = {
  lead: l(
    'تشمل أنشطة WaysZ إدارة وتشغيل الفنادق والشقق الفندقية والقرى السياحية. نتسلّم منشأتك بمسؤولية من يعرف قيمتها، ونديرها يومًا بيوم بمعايير الضيافة الراقية: ضيف يُستقبل كما يليق به، وفريق يعمل بانضباط، وأرقام واضحة بين يديك، واستثمار يُصان وتنمو قيمته عامًا بعد عام. ونرحّب بطلبات التعاون من ملّاك المنشآت الفندقية والمستثمرين في قطاع الضيافة.',
    'WaysZ manages and operates hotels, serviced apartments and tourist resorts. We take on your property with the care of people who know its worth, and run it day by day to the standards of fine hospitality: guests welcomed as they deserve, a team that works with discipline, clear figures in your hands, and an investment that is protected and grows in value year after year. We welcome cooperation requests from hotel owners and investors in the hospitality sector.',
  ),
  how: l('اكتشف كيف نعمل', 'See how we work'),
};

// 2 · You own it. We run it.
export const OWN = {
  title: l('أنت تملك الفندق.. ونحن نحمل همّ تشغيله', 'You own the hotel. We carry the weight of running it.'),
  text: l(
    'الفندق استثمار لا ينام: استقبال على مدار الساعة، وتفاصيل يومية لا تنتهي، وفريق كبير، وضيوف تختلف توقعاتهم، وسوق يتغير مع كل موسم. نحن هنا لنحمل عنك هذا كله، ونترك لك ما يهمك حقًا: أصل يُدار باحتراف، وعائد تتابعه بوضوح، وقرارات كبرى تبقى في يدك.',
    'A hotel is an investment that never sleeps: a front desk open around the clock, daily details that never end, a large team, guests with different expectations, and a market that shifts with every season. We are here to carry all of it for you, and leave you what truly matters: an asset run professionally, a return you follow clearly, and the big decisions that stay in your hands.',
  ),
  pillars: [
    {
      key: 'guest',
      name: l('الضيف', 'The guest'),
      text: l(
        'تجربة تُدار بعناية من لحظة الحجز إلى لحظة الوداع، فيعود الضيف إليك ويوصي بك.',
        'An experience run with care from the moment of booking to the moment of farewell — so the guest comes back, and recommends you.',
      ),
    },
    {
      key: 'team',
      name: l('الفريق', 'The team'),
      text: l(
        'فريق مختار ومدرَّب، يعمل بمعايير واضحة وانضباط يومي، ويعرف أن كل تفصيلة تُحسب.',
        'A team that is chosen and trained, working to clear standards and daily discipline, knowing that every detail counts.',
      ),
    },
    {
      key: 'investment',
      name: l('الاستثمار', 'The investment'),
      text: l(
        'أصل يُصان، وتكاليف مضبوطة، وإيرادات تُدار بذكاء، فتنمو قيمة منشأتك عامًا بعد عام.',
        'An asset that is cared for, costs under control and revenue managed intelligently — so the value of your property grows year after year.',
      ),
    },
  ],
  staged: l(
    'الفندق الناجح ليس مبنًى جميلًا فحسب.. بل حياةٌ تُدار بعناية كل يوم.',
    'A successful hotel is more than a beautiful building. It is a life run with care, every single day.',
  ),
};

// 3 · What we manage
export const PROPERTIES = {
  title: l('منشآت نعرف لغتها', 'Properties whose language we speak'),
  intro: l(
    'لكل منشأة ضيوفها وإيقاعها واقتصادها، ولذلك نصمم التشغيل على مقاس منشأتك، لا على قالب جاهز.',
    'Every property has its own guests, its own rhythm and its own economics — so we shape the operation around your property, never around a ready-made template.',
  ),
  items: [
    {
      key: 'hotel',
      name: l('الفنادق', 'Hotels'),
      text: l(
        'من فنادق المدن ورجال الأعمال إلى الفنادق الفاخرة، حيث يُقاس النجاح بدقة الخدمة وسرعة الاستجابة وتجربة لا تُنسى.',
        'From city and business hotels to luxury hotels — where success is measured in precise service, quick response and an experience guests never forget.',
      ),
    },
    {
      key: 'apartments',
      name: l('الشقق الفندقية', 'Serviced apartments'),
      text: l(
        'راحة البيت بخدمة الفندق، لإقامات قصيرة وطويلة، بإدارة تحافظ على الوحدات وتسويق يصل بها إلى النزلاء المناسبين.',
        'The comfort of home with the service of a hotel, for short and long stays — with management that keeps every unit in shape and marketing that brings it the right residents.',
      ),
    },
    {
      key: 'resorts',
      name: l('القرى السياحية', 'Tourist resorts'),
      text: l(
        'منتجعات على البحر وفي قلب الطبيعة، بتشغيل متكامل للإقامة والمطاعم والشواطئ والأنشطة، في كل موسم.',
        'Resorts by the sea and in the heart of nature, with complete operation of the stay, the restaurants, the beaches and the activities — in every season.',
      ),
    },
  ],
};

// 4 · What we run — department by department (nine floors of the elevator)
export const DEPARTMENTS = {
  title: l('كل ما يحتاجه فندقك.. تحت إدارة واحدة', 'Everything your hotel needs, under one management'),
  intro: l(
    'نتولى التشغيل الكامل لمنشأتك قسمًا قسمًا، بمعيار واحد، وفريق واحد، وتقرير واحد يصل إليك.',
    'We take on the full operation of your property, department by department — one standard, one team, and one report that reaches you.',
  ),
  items: [
    {
      key: 'front',
      name: l('الاستقبال وتجربة الضيف', 'Front office & guest experience'),
      text: l(
        'استقبال يليق بالضيف من أول لحظة، وإجراءات وصول ومغادرة سلسة، وكونسيرج يعرف ما يريده الضيف قبل أن يطلبه.',
        'A welcome worthy of the guest from the very first moment, smooth arrivals and departures, and a concierge who knows what the guest wants before they ask.',
      ),
    },
    {
      key: 'housekeeping',
      name: l('الإشراف الداخلي', 'Housekeeping'),
      text: l(
        'غرف وأجنحة ومساحات عامة بنظافة وعناية لا تقبل التهاون، وفق معايير فحص يومية.',
        'Rooms, suites and public spaces kept with a care that allows no compromise, checked to daily standards.',
      ),
    },
    {
      key: 'food',
      name: l('الأغذية والمشروبات', 'Food & beverage'),
      text: l(
        'مطاعم ومقاهٍ وخدمة غرف وولائم، بقوائم مدروسة وتكلفة مضبوطة وجودة ثابتة.',
        'Restaurants, cafés, room service and banqueting — with considered menus, controlled costs and consistent quality.',
      ),
    },
    {
      key: 'revenue',
      name: l('الإيرادات والحجوزات', 'Revenue & reservations'),
      text: l(
        'تسعير مرن يتبع المواسم والطلب، وإدارة لقنوات الحجز المباشرة والإلكترونية، لتحقيق أفضل عائد ممكن من كل غرفة.',
        'Flexible pricing that follows the seasons and the demand, and management of direct and online booking channels — to get the best possible return from every room.',
      ),
    },
    {
      key: 'sales',
      name: l('المبيعات والتسويق', 'Sales & marketing'),
      text: l(
        'هوية واضحة لمنشأتك، وحضور رقمي قوي، وعلاقات مع الشركات ووكلاء السفر ومنظمي الفعاليات.',
        'A clear identity for your property, a strong digital presence, and relationships with companies, travel agents and event organizers.',
      ),
    },
    {
      key: 'people',
      name: l('الفريق والتدريب', 'People & training'),
      text: l(
        'اختيار الكفاءات وتدريبها وتقييمها باستمرار، لأن الضيافة في النهاية يصنعها الناس.',
        'Choosing talent, training it and assessing it continuously — because, in the end, hospitality is made by people.',
      ),
    },
    {
      key: 'finance',
      name: l('المالية والرقابة', 'Finance & controls'),
      text: l(
        'موازنات وتقارير دورية ورقابة على التكاليف والمشتريات، فتعرف أين يُنفَق كل مبلغ وماذا يعود به.',
        'Budgets, regular reports and control of costs and purchasing — so you know where every amount is spent, and what it brings back.',
      ),
    },
    {
      key: 'engineering',
      name: l('الصيانة والحفاظ على الأصل', 'Engineering & asset care'),
      text: l(
        'صيانة وقائية ومتابعة فنية للمبنى وأنظمته وتجهيزاته، تحافظ على منشأتك كأنها افتُتحت بالأمس.',
        'Preventive maintenance and technical care of the building, its systems and its equipment — keeping your property as if it opened yesterday.',
      ),
    },
    {
      key: 'quality',
      name: l('الجودة والسلامة والامتثال', 'Quality, safety & compliance'),
      text: l(
        'معايير واضحة للجودة والسلامة والصحة، ومتابعة للتراخيص والاشتراطات الرسمية، بدعم من الفريق القانوني في WaysZ.',
        'Clear standards of quality, safety and hygiene, and follow-up on licences and official requirements — backed by the WaysZ legal team.',
      ),
    },
  ],
};

// 5 · We start from where you are
export const STAGES = {
  title: l('نبدأ معك من حيث أنت', 'We start from where you are'),
  intro: l(
    'سواء كان فندقك فكرة على الورق، أو مبنًى قيد الإنشاء، أو منشأة تعمل وتحتاج إلى نَفَس جديد، نعرف كيف نرافقك.',
    'Whether your hotel is an idea on paper, a building under construction, or an operating property that needs a new breath — we know how to walk with you.',
  ),
  items: [
    {
      key: 'paper',
      name: l('مشروع على الورق', 'A project on paper'),
      text: l(
        'رؤية تشغيلية للمشروع: دراسة السوق والمفهوم والفئة المستهدفة، ومراجعة التصميمات من منظور التشغيل قبل أن يبدأ البناء.',
        "An operational vision for the project: the market, the concept and the target guests, and a review of the designs from the operator's point of view before construction begins.",
      ),
    },
    {
      key: 'preopening',
      name: l('ما قبل الافتتاح', 'Pre-opening'),
      text: l(
        'نجهّز فندقك ليوم افتتاحه: نستقطب الفريق وندربه، ونُعد أنظمة التشغيل والحجز، ونختار الموردين، ونضع خطة التسويق والإطلاق.',
        'We prepare your hotel for its opening day: we recruit and train the team, set up the operating and booking systems, select the suppliers, and build the marketing and launch plan.',
      ),
    },
    {
      key: 'opening',
      name: l('الافتتاح والتشغيل', 'Opening & operation'),
      text: l(
        'افتتاح منظم يليق باسم منشأتك، ثم تشغيل يومي كامل بمعايير ثابتة وتقارير منتظمة.',
        "An orderly opening worthy of your property's name, then full daily operation to steady standards, with regular reports.",
      ),
    },
    {
      key: 'repositioning',
      name: l('إعادة التموضع', 'Repositioning an operating hotel'),
      text: l(
        'تقييم شامل لمنشأة قائمة، وخطة لرفع جودة الخدمة وتحسين الإيرادات وتجديد صورتها في السوق.',
        'A full assessment of an existing property, and a plan to raise the quality of service, improve revenue and renew its image in the market.',
      ),
    },
  ],
};

// 6 · How we work with you (five steps) — id="how"
export const HOW = {
  title: l('من أول حديث.. إلى أول ضيف', 'From the first conversation to the first guest'),
  steps: [
    {
      name: l('نستمع ونزور', 'We listen and visit'),
      text: l(
        'نجلس معك لنفهم رؤيتك وأهدافك، ونزور منشأتك أو موقع مشروعك.',
        "We sit with you to understand your vision and your goals, and we visit your property or your project's site.",
      ),
    },
    {
      name: l('التقييم', 'The assessment'),
      text: l(
        'ندرس المنشأة والسوق والفريق والأداء الحالي، ونحدد الفرص ومواطن التحسين بوضوح.',
        'We study the property, the market, the team and the current performance, and set out the opportunities and the room for improvement clearly.',
      ),
    },
    {
      name: l('خطة وعرض واضح', 'A clear plan and offer'),
      text: l(
        'نقدم لك خطة التشغيل ونموذج التعاون والتزامات الطرفين وطريقة التقارير، مكتوبة وواضحة قبل أي توقيع.',
        "We present the operating plan, the cooperation model, both parties' commitments and the way we will report — written and clear before anything is signed.",
      ),
    },
    {
      name: l('التسلّم والانطلاق', 'Handover & launch'),
      text: l(
        'نتسلّم التشغيل بخطة انتقال منظمة لا تربك ضيوفك ولا فريقك، ثم ننطلق.',
        'We take over the operation with an orderly transition plan that unsettles neither your guests nor your team — and then we begin.',
      ),
    },
    {
      name: l('متابعة وتقارير', 'Follow-up & reports'),
      text: l(
        'تقارير دورية واجتماعات منتظمة معك، تعرف فيها أين يقف فندقك وإلى أين يتجه.',
        'Regular reports and meetings with you, so you always know where your hotel stands and where it is heading.',
      ),
    },
  ],
};

// 7 · What you gain
export const GAINS = {
  title: l('ماذا تكسب حين تسلّمنا مفتاح فندقك؟', "What you gain when you hand us your hotel's key"),
  items: [
    {
      key: 'peace',
      name: l('راحة البال', 'Peace of mind'),
      text: l(
        'أنت المالك وصاحب القرارات الكبرى، ونحن نحمل عنك تفاصيل التشغيل اليومية بكل ما فيها.',
        'You are the owner and the one who makes the big decisions; we carry the daily details of the operation for you, all of them.',
      ),
    },
    {
      key: 'transparency',
      name: l('شفافية كاملة', 'Full transparency'),
      text: l(
        'تقارير واضحة ومنتظمة عن الإيرادات والتكاليف والإشغال ورضا الضيوف، بلا مصطلحات تُخفي الحقيقة.',
        'Clear, regular reports on revenue, costs, occupancy and guest satisfaction — with no jargon to hide the truth.',
      ),
    },
    {
      key: 'asset',
      name: l('أصل تنمو قيمته', 'An asset that grows in value'),
      text: l(
        'صيانة وقائية وإدارة واعية تحفظ منشأتك وترفع قيمتها في السوق.',
        'Preventive maintenance and careful management that protect your property and raise its value in the market.',
      ),
    },
    {
      key: 'guests',
      name: l('ضيوف يعودون', 'Guests who come back'),
      text: l(
        'تجربة يتحدث عنها الضيف ويعود من أجلها، وسمعة تُبنى تقييمًا بعد تقييم.',
        'An experience guests talk about and return for, and a reputation built one review at a time.',
      ),
    },
    {
      key: 'revenue',
      name: l('إيرادات تُدار بذكاء', 'Revenue managed intelligently'),
      text: l(
        'تسعير وتسويق وقنوات بيع تعمل معًا، لتحقيق أفضل عائد ممكن في كل موسم.',
        'Pricing, marketing and sales channels working together, for the best possible return in every season.',
      ),
    },
    {
      key: 'standards',
      name: l('معايير لا تتراجع', 'Standards that never slip'),
      text: l(
        'معايير واضحة للجودة والسلامة، ومتابعة دائمة للتراخيص والاشتراطات.',
        'Clear standards of quality and safety, and constant follow-up on licences and requirements.',
      ),
    },
  ],
};

// 8 · Your hotel, in front of you
export const REPORT = {
  title: l('فندقك أمامك.. في كل وقت', 'Your hotel, in front of you, at any time'),
  text: l(
    'نؤمن بأن ثقة المالك تُبنى بالوضوح. لذلك تصلك تقارير دورية منظمة عن أداء فندقك: الإيرادات، والتكاليف، ونسب الإشغال، وتقييمات الضيوف، وحالة الصيانة، والخطة القادمة. ومع فريق البرمجيات في WaysZ، يمكن أن نبني لفندقك لوحة متابعة رقمية تراها من أي مكان.',
    "We believe an owner's trust is built on clarity. So you receive regular, organized reports on your hotel's performance: revenue, costs, occupancy, guest reviews, the state of maintenance and the plan ahead. And with the WaysZ software team, we can build your hotel a digital dashboard you can follow from anywhere.",
  ),
  // decorative report visual — words only, NO figures
  labels: [
    l('الإيرادات', 'Revenue'),
    l('التكاليف', 'Costs'),
    l('الإشغال', 'Occupancy'),
    l('رضا الضيوف', 'Guest satisfaction'),
    l('الصيانة', 'Maintenance'),
    l('الخطة القادمة', 'The plan ahead'),
  ],
};

// 9 · Your hotel draws on all of WaysZ (href: Arabic path, localized in the view; 'visa' = site.visaSite)
export const TEAM = {
  title: l('فندقك يستفيد من WaysZ كلها', 'Your hotel draws on all of WaysZ'),
  intro: l(
    'ما لا تقدمه شركة إدارة فنادق تقليدية، تقدمه WaysZ؛ لأنها تجمع تحت سقف واحد خبرات متكاملة تخدم فندقك مباشرة.',
    'What a traditional hotel management company cannot offer, WaysZ can — because it brings together, under one roof, expertise that serves your hotel directly.',
  ),
  items: [
    {
      key: 'legal',
      href: '/services/legal-services/',
      name: l('القانون', 'Legal'),
      text: l(
        'عقود التشغيل والموردين والعاملين، والتراخيص، وحماية مصالحك القانونية، مع فريقنا القانوني.',
        'Operating, supplier and employment contracts, licences, and the protection of your legal interests — with our legal team.',
      ),
    },
    {
      key: 'events',
      href: '/services/exhibitions-conferences/',
      name: l('الفعاليات', 'Events'),
      text: l(
        'مؤتمرات ومعارض وفعاليات تجلب الضيوف إلى قاعاتك وغرفك، مع فريق المعارض والمؤتمرات الدولية.',
        'Conferences, exhibitions and events that bring guests to your halls and your rooms — with our international exhibitions & conferences team.',
      ),
    },
    {
      key: 'software',
      href: '/services/software-technology/',
      name: l('التقنية', 'Technology'),
      text: l(
        'موقع فندقك، ومحرك الحجز المباشر، وأنظمة التشغيل ولوحات المتابعة، مع فريق البرمجيات والتقنية.',
        "Your hotel's website, its direct booking engine, operating systems and dashboards — with our software & technology team.",
      ),
    },
    {
      key: 'translation',
      href: '/services/certified-translation/',
      name: l('الترجمة', 'Translation'),
      text: l(
        'محتوى منشأتك وقوائمها ووثائقها بكل اللغات التي يتحدثها ضيوفك، مع فريق الترجمة المعتمدة والفورية.',
        "Your property's content, menus and documents in every language your guests speak — with our certified translation & interpreting team.",
      ),
    },
    {
      key: 'travel',
      href: 'visa',
      name: l('التأشيرات والسفر', 'Visas & travel'),
      text: l(
        'دعم ضيوفك الدوليين وفريقك القادم من الخارج في التأشيرات وإجراءات السفر، عبر WaysZ Visa.',
        'Support for your international guests and your staff coming from abroad with visas and travel procedures, through WaysZ Visa.',
      ),
    },
  ],
};

// 10 · FAQ (for owners and investors)
export const FAQ = {
  items: [
    {
      q: l('هل أظل صاحب القرار في فندقي؟', 'Do I remain the decision-maker for my hotel?'),
      a: l(
        'نعم. أنت المالك، والقرارات الكبرى كالميزانيات والاستثمارات والتوجه العام تبقى معك. نحن نتولى التشغيل اليومي وفق خطة نتفق عليها معًا، ونعرض عليك النتائج بانتظام.',
        'Yes. You are the owner, and the big decisions — budgets, investments and the overall direction — stay with you. We run the daily operation according to a plan we agree on together, and we present the results to you regularly.',
      ),
    },
    {
      q: l('هل تعملون مع فندق ما زال قيد الإنشاء؟', 'Do you work with a hotel that is still under construction?'),
      a: l(
        'نعم، ويُفضَّل أن نبدأ مبكرًا؛ فمراجعة المشروع من منظور التشغيل قبل اكتماله توفر عليك كثيرًا من التعديلات لاحقًا.',
        "Yes — and the earlier the better: reviewing the project from the operator's point of view before it is finished saves you many changes later.",
      ),
    },
    {
      q: l('لدي فريق عمل بالفعل، فماذا يحدث له؟', 'I already have a team. What happens to it?'),
      a: l(
        'نبدأ بتقييم الفريق الحالي، ونبني على الكفاءات الموجودة بالتدريب والتطوير، ونستكمل ما ينقص. الهدف فريق واحد بمعايير واحدة.',
        'We start by assessing the current team, build on the talent already there through training and development, and complete what is missing. The goal is one team, with one standard.',
      ),
    },
    {
      q: l('كيف أتابع أداء فندقي؟', "How do I follow my hotel's performance?"),
      a: l(
        'عبر تقارير دورية واجتماعات منتظمة، ويمكن أن نبني لفندقك لوحة متابعة رقمية تراها من أي مكان.',
        'Through regular reports and meetings — and we can build your hotel a digital dashboard you can follow from anywhere.',
      ),
    },
    {
      q: l('هل تديرون الشقق الفندقية والقرى السياحية أيضًا؟', 'Do you also manage serviced apartments and tourist resorts?'),
      a: l(
        'نعم، نتولى إدارة وتشغيل الفنادق والشقق الفندقية والقرى السياحية، ونصمم خطة التشغيل على مقاس كل منشأة.',
        'Yes. We manage and operate hotels, serviced apartments and tourist resorts, and shape the operating plan around each property.',
      ),
    },
    {
      q: l('ما الخطوة الأولى؟', 'What is the first step?'),
      a: l(
        'تواصل معنا عبر النموذج واختر «إدارة وتشغيل الفنادق»، وأخبرنا باختصار عن منشأتك أو مشروعك، وسنرتب معك لقاءً للتعارف وفهم احتياجك.',
        'Contact us through the form, choose "Hotel Management & Operation", and tell us briefly about your property or project. We\'ll arrange a meeting to get to know you and understand what you need.',
      ),
    },
  ],
};

// 11 · Call
export const CALL = {
  title: l('سلّمنا المفتاح.. وسنفتح لفندقك أبوابًا جديدة.', "Hand us the key, and we'll open new doors for your hotel."),
  text: l(
    'أخبرنا عن فندقك أو منتجعك أو مشروعك الفندقي، وسنعود إليك لنرتب لقاءً نفهم فيه رؤيتك، ونريك كيف يمكن أن تُدار منشأتك.',
    "Tell us about your hotel, your resort or your hotel project, and we'll get back to you to arrange a meeting where we understand your vision — and show you how your property could be run.",
  ),
  email: l('تواصل عبر البريد', 'Email us'),
};
