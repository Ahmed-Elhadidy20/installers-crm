import { AppState, QuoteItem, QuoteStatus, ItemKind } from './models';

const it = (kind: ItemKind, name: string, qty: number, price: number): QuoteItem =>
  ({ id: 'qi-' + Math.random().toString(36).slice(2, 9), kind, name, qty, price });

export function seedState(): AppState {
  const clients = [
    { id: 'c1', name: 'شركة النور للتجارة', phone: '01001234567', address: 'شارع الجيش، بلقاس، الدقهلية', source: 'referral' as const, notes: 'بتتعامل معانا من 2023، بتسأل على صيانة كل 6 شهور.', createdAt: '2026-06-04' },
    { id: 'c2', name: 'فيلا م. أحمد سمير', phone: '01112345678', address: 'حي الزهور، المنصورة', source: 'whatsapp' as const, notes: 'عايز يشوف الكاميرات من الموبايل، والشبكة عنده ضعيفة.', createdAt: '2026-06-21' },
    { id: 'c3', name: 'سوبر ماركت الأمانة', phone: '01223456789', address: 'شارع 23 يوليو، بلقاس', source: 'walkin' as const, notes: 'فاتورة باسم المحل، بيحب الدفع كاش.', createdAt: '2026-07-02' },
    { id: 'c4', name: 'مصنع الدلتا للبلاستيك', phone: '01098765432', address: 'المنطقة الصناعية، جمصة', source: 'referral' as const, notes: 'مسؤول الصيانة م. طارق — لازم تصريح دخول قبل الزيارة.', createdAt: '2026-07-19' },
    { id: 'c5', name: 'صيدلية الشفاء', phone: '01144556677', address: 'ميدان الساعة، بلقاس', source: 'facebook' as const, notes: 'الكاميرات على واجهة الصيدلية والكاشير.', createdAt: '2026-08-08' },
    { id: 'c6', name: 'عيادة د. هالة فتحي', phone: '01277889900', address: 'شارع الترعة، ميت غمر', source: 'referral' as const, notes: 'عايزة تسجيل صوت وصورة في غرفة الانتظار.', createdAt: '2026-08-30' },
    { id: 'c7', name: 'مزرعة الرحمة', phone: '01066554433', address: 'طريق شربين الزراعي', source: 'whatsapp' as const, notes: 'مسافة بعيدة، بنجهز الزيارة مع زيارات تانية في نفس اليوم.', createdAt: '2026-09-14' },
    { id: 'c8', name: 'مكتب مصر للمقاولات', phone: '01199887766', address: 'برج النيل، شارع الجمهورية، المنصورة', source: 'other' as const, notes: 'بيطلبوا عروض باسم الشركة مع الرقم الضريبي.', createdAt: '2026-09-27' },
    { id: 'c9', name: 'محل موبايلات النخبة', phone: '01233445566', address: 'شارع الجلاء، بلقاس', source: 'facebook' as const, notes: 'طلب كاميرا على الكاشير وواحدة على الباب.', createdAt: '2026-10-11' },
    { id: 'c10', name: 'فيلا د. عمرو حجازي', phone: '01555667788', address: 'كمبوند الياسمين، جمصة', source: 'referral' as const, notes: 'بيتابع من القاهرة، كل التواصل واتساب.', createdAt: '2026-10-26' },
  ];

  const q = (
    id: string, number: string, clientId: string, date: string, validUntil: string,
    items: QuoteItem[], status: QuoteStatus, notes = '', discount = 0
  ) => ({ id, number, clientId, date, validUntil, items, discount, status, notes, createdAt: date });

  const quotes = [
    q('q1', 'Q-2026-041', 'c1', '2026-06-08', '2026-06-22', [
      it('camera', 'كاميرا Hikvision 2MP داخلية', 8, 950),
      it('dvr', 'جهاز تسجيل DVR 8 قنوات', 1, 2600),
      it('cable', 'كابل 305 متر + وصلات', 1, 1900),
      it('install', 'تركيب وتشغيل وضبط الموبايل', 8, 250),
    ], 'accepted'),
    q('q2', 'Q-2026-042', 'c2', '2026-06-24', '2026-07-08', [
      it('camera', 'كاميرا IP 4MP خارجية', 6, 1850),
      it('camera', 'كاميرا IP 4MP داخلية', 4, 1650),
      it('dvr', 'جهاز NVR 8 قنوات', 1, 4200),
      it('cable', 'كابل شبكة 305 متر', 1, 2400),
      it('install', 'تركيب وتشغيل وربط الموبايل', 10, 300),
    ], 'accepted'),
    q('q3', 'Q-2026-043', 'c3', '2026-07-05', '2026-07-19', [
      it('camera', 'كاميرا Hikvision 2MP', 4, 950),
      it('dvr', 'جهاز تسجيل DVR 4 قنوات', 1, 1800),
      it('cable', 'كابل 100 متر', 1, 700),
      it('install', 'تركيب وتشغيل', 4, 250),
    ], 'accepted', 'خصم عميل قديم', 300),
    q('q4', 'Q-2026-044', 'c4', '2026-07-22', '2026-08-05', [
      it('camera', 'كاميرا IP 5MP خارجية', 16, 2100),
      it('dvr', 'جهاز NVR 32 قناة', 1, 9500),
      it('cable', 'كابل شبكة 305 متر', 3, 2400),
      it('install', 'تركيب وتشغيل وتدريب المسؤول', 16, 350),
    ], 'accepted', 'مطلوب تصريح دخول للمصنع', 1500),
    q('q5', 'Q-2026-045', 'c5', '2026-08-10', '2026-08-24', [
      it('camera', 'كاميرا Hikvision 5MP', 3, 1450),
      it('dvr', 'جهاز DVR 4 قنوات', 1, 1800),
      it('cable', 'كابل 100 متر', 1, 700),
      it('install', 'تركيب وتشغيل', 3, 250),
    ], 'accepted'),
    q('q6', 'Q-2026-046', 'c6', '2026-09-01', '2026-09-15', [
      it('camera', 'كاميرا IP 4MP داخلية', 4, 1650),
      it('camera', 'كاميرا بصوت في غرفة الانتظار', 1, 2200),
      it('dvr', 'جهاز NVR 8 قنوات', 1, 4200),
      it('cable', 'كابل شبكة 100 متر', 1, 950),
      it('install', 'تركيب وتشغيل', 5, 300),
    ], 'accepted'),
    q('q7', 'Q-2026-047', 'c7', '2026-09-16', '2026-09-30', [
      it('camera', 'كاميرا IP 4MP خارجية مع حماية', 6, 2400),
      it('dvr', 'جهاز NVR 8 قنوات', 1, 4200),
      it('cable', 'كابل شبكة 305 متر', 1, 2400),
      it('install', 'تركيب وتشغيل (مسافة بعيدة)', 6, 450),
    ], 'accepted', 'الزيارة بتتظبط مع زيارات تانية في نفس اليوم', 500),
    q('q8', 'Q-2026-048', 'c8', '2026-09-29', '2026-10-13', [
      it('camera', 'كاميرا IP 5MP داخلية', 10, 1850),
      it('dvr', 'جهاز NVR 16 قناة', 1, 6200),
      it('cable', 'كابل شبكة 305 متر', 2, 2400),
      it('install', 'تركيب وتشغيل', 10, 350),
    ], 'sent'),
    q('q9', 'Q-2026-049', 'c9', '2026-10-12', '2026-10-26', [
      it('camera', 'كاميرا Hikvision 2MP', 2, 950),
      it('dvr', 'جهاز DVR 4 قنوات', 1, 1800),
      it('cable', 'كابل 50 متر', 1, 450),
      it('install', 'تركيب وتشغيل', 2, 250),
    ], 'accepted'),
    q('q10', 'Q-2026-050', 'c10', '2026-10-28', '2026-11-11', [
      it('camera', 'كاميرا IP 5MP خارجية', 8, 2100),
      it('camera', 'كاميرا IP 4MP داخلية', 4, 1650),
      it('dvr', 'جهاز NVR 16 قنوات', 1, 6200),
      it('cable', 'كابل شبكة 305 متر', 2, 2400),
      it('install', 'تركيب وتشغيل وربط الموبايل', 12, 350),
    ], 'accepted', 'العميل في القاهرة، التنسيق واتساب'),
    q('q11', 'Q-2026-051', 'c1', '2026-11-05', '2026-11-19', [
      it('camera', 'كاميرا IP 4MP للمخزن الجديد', 4, 1850),
      it('cable', 'كابل شبكة 100 متر', 1, 950),
      it('install', 'تركيب وتشغيل', 4, 300),
    ], 'accepted', 'توسعة فرع المخزن'),
    q('q12', 'Q-2026-052', 'c3', '2026-11-14', '2026-11-28', [
      it('camera', 'كاميرا Hikvision 2MP', 3, 950),
      it('install', 'تركيب وتشغيل', 3, 250),
    ], 'rejected', 'العميل أجّل الشراء لبعد الموسم', 0),
    q('q13', 'Q-2026-053', 'c5', '2026-11-24', '2026-12-08', [
      it('camera', 'كاميرا IP 5MP خارجية', 2, 2100),
      it('dvr', 'جهاز NVR 8 قنوات', 1, 4200),
      it('install', 'تركيب وتشغيل', 2, 350),
    ], 'sent'),
    q('q14', 'Q-2026-054', 'c4', '2026-12-03', '2026-12-17', [
      it('camera', 'كاميرا حرارية للمخزن', 2, 12500),
      it('dvr', 'جهاز NVR 16 قنوات', 1, 6200),
      it('cable', 'كابل شبكة 305 متر', 1, 2400),
      it('install', 'تركيب وتشغيل', 3, 500),
    ], 'sent', 'عرض فحص حراري لخط الإنتاج'),
    q('q15', 'Q-2026-055', 'c6', '2026-12-08', '2026-12-22', [
      it('camera', 'كاميرا IP 4MP داخلية', 2, 1650),
      it('install', 'تركيب وتشغيل', 2, 300),
    ], 'draft', 'مسودة — مستني تأكيد عدد الكاميرات'),
  ] as any[];

  const projects = [
    { id: 'p1', number: 'P-2026-021', clientId: 'c1', quoteId: 'q1', title: 'كاميرات مخزن شركة النور', value: 14100, status: 'done', installDate: '2026-06-15', technicianId: 't1', siteNotes: 'الكابل اتسلك في مواسير على السقف.', warrantyMonths: 12, createdAt: '2026-06-10' },
    { id: 'p2', number: 'P-2026-022', clientId: 'c2', quoteId: 'q2', title: 'شبكة كاميرات فيلا الزهور', value: 29000, status: 'done', installDate: '2026-07-02', technicianId: 't2', siteNotes: 'الراوتر اتغير لـ TP-Link Archer C6 عشان البث.', warrantyMonths: 24, createdAt: '2026-06-28' },
    { id: 'p3', number: 'P-2026-023', clientId: 'c3', quoteId: 'q3', title: 'كاميرات سوبر ماركت الأمانة', value: 6700, status: 'done', installDate: '2026-07-12', technicianId: 't1', siteNotes: 'كاميرا على الكاشير وكاميرا على الباب.', warrantyMonths: 12, createdAt: '2026-07-07' },
    { id: 'p4', number: 'P-2026-024', clientId: 'c4', quoteId: 'q4', title: 'نظام مراقبة مصنع الدلتا', value: 73000, status: 'done', installDate: '2026-08-18', technicianId: 't3', siteNotes: 'تصريح دخول باسم فني التركيب، الشغل من 8 ص لـ 2 م.', warrantyMonths: 24, createdAt: '2026-08-01' },
    { id: 'p5', number: 'P-2026-025', clientId: 'c5', quoteId: 'q5', title: 'كاميرات صيدلية الشفاء', value: 8200, status: 'done', installDate: '2026-08-24', technicianId: 't2', siteNotes: '', warrantyMonths: 12, createdAt: '2026-08-14' },
    { id: 'p6', number: 'P-2026-026', clientId: 'c6', quoteId: 'q6', title: 'كاميرات عيادة د. هالة', value: 15600, status: 'done', installDate: '2026-09-10', technicianId: 't1', siteNotes: 'كاميرا الصوت في ركن الانتظار.', warrantyMonths: 12, createdAt: '2026-09-03' },
    { id: 'p7', number: 'P-2026-027', clientId: 'c7', quoteId: 'q7', title: 'كاميرات مزرعة الرحمة', value: 24800, status: 'done', installDate: '2026-10-02', technicianId: 't3', siteNotes: 'الكاميرات على أسوار المزرعة، حماية من الشمس.', warrantyMonths: 12, createdAt: '2026-09-18' },
    { id: 'p8', number: 'P-2026-028', clientId: 'c9', quoteId: 'q9', title: 'كاميرات محل النخبة', value: 5100, status: 'done', installDate: '2026-10-20', technicianId: 't2', siteNotes: '', warrantyMonths: 12, createdAt: '2026-10-14' },
    { id: 'p9', number: 'P-2026-029', clientId: 'c10', quoteId: 'q10', title: 'نظام كاميرات فيلا الياسمين', value: 45500, status: 'in_progress', installDate: '2026-11-20', technicianId: 't1', siteNotes: 'الطابق الأرضي خلص، فاضل الدور الأول والسطح.', warrantyMonths: 24, createdAt: '2026-11-02' },
    { id: 'p10', number: 'P-2026-030', clientId: 'c1', quoteId: 'q11', title: 'توسعة مخزن شركة النور', value: 10500, status: 'scheduled', installDate: '2026-12-16', technicianId: 't2', siteNotes: 'المخزن الجديد في بلقاس، الكهرباء جاهزة.', warrantyMonths: 12, createdAt: '2026-11-08' },
    { id: 'p11', number: 'P-2026-031', clientId: 'c6', quoteId: '', title: 'صيانة سنترال العيادة', value: 2500, status: 'scheduled', installDate: '2026-12-18', technicianId: 't3', siteNotes: 'استبدال بطاقة خط خارجي.', warrantyMonths: 0, createdAt: '2026-12-06' },
  ] as any[];

  const invoices = [
    { id: 'inv1', number: 'INV-2026-041', projectId: 'p1', clientId: 'c1', date: '2026-06-10', amount: 7000, note: 'دفعة مقدمة' },
    { id: 'inv2', number: 'INV-2026-042', projectId: 'p1', clientId: 'c1', date: '2026-06-18', amount: 7100, note: 'الباقي بعد التشغيل' },
    { id: 'inv3', number: 'INV-2026-043', projectId: 'p2', clientId: 'c2', date: '2026-06-28', amount: 15000, note: 'دفعة مقدمة' },
    { id: 'inv4', number: 'INV-2026-044', projectId: 'p2', clientId: 'c2', date: '2026-07-06', amount: 14000, note: 'الباقي' },
    { id: 'inv5', number: 'INV-2026-045', projectId: 'p3', clientId: 'c3', date: '2026-07-08', amount: 6700, note: 'فاتورة كاملة' },
    { id: 'inv6', number: 'INV-2026-046', projectId: 'p4', clientId: 'c4', date: '2026-08-02', amount: 40000, note: 'دفعة مقدمة 55%' },
    { id: 'inv7', number: 'INV-2026-047', projectId: 'p4', clientId: 'c4', date: '2026-08-25', amount: 33000, note: 'الباقي بعد الاستلام' },
    { id: 'inv8', number: 'INV-2026-048', projectId: 'p5', clientId: 'c5', date: '2026-08-15', amount: 4000, note: 'دفعة مقدمة' },
    { id: 'inv9', number: 'INV-2026-049', projectId: 'p5', clientId: 'c5', date: '2026-08-28', amount: 4200, note: 'الباقي' },
    { id: 'inv10', number: 'INV-2026-050', projectId: 'p6', clientId: 'c6', date: '2026-09-04', amount: 8000, note: 'دفعة مقدمة' },
    { id: 'inv11', number: 'INV-2026-051', projectId: 'p6', clientId: 'c6', date: '2026-09-14', amount: 7600, note: 'الباقي' },
    { id: 'inv12', number: 'INV-2026-052', projectId: 'p7', clientId: 'c7', date: '2026-09-20', amount: 12000, note: 'دفعة مقدمة' },
    { id: 'inv13', number: 'INV-2026-053', projectId: 'p7', clientId: 'c7', date: '2026-10-06', amount: 12800, note: 'الباقي' },
    { id: 'inv14', number: 'INV-2026-054', projectId: 'p8', clientId: 'c9', date: '2026-10-15', amount: 5100, note: 'فاتورة كاملة' },
    { id: 'inv15', number: 'INV-2026-055', projectId: 'p9', clientId: 'c10', date: '2026-11-04', amount: 20000, note: 'دفعة مقدمة' },
    { id: 'inv16', number: 'INV-2026-056', projectId: 'p9', clientId: 'c10', date: '2026-11-24', amount: 15000, note: 'دفعة بعد الدور الأرضي' },
    { id: 'inv17', number: 'INV-2026-057', projectId: 'p10', clientId: 'c1', date: '2026-11-10', amount: 5000, note: 'دفعة مقدمة' },
  ];

  const payments = [
    { id: 'pay1', invoiceId: 'inv1', projectId: 'p1', date: '2026-06-10', amount: 7000, method: 'cash', note: '' },
    { id: 'pay2', invoiceId: 'inv2', projectId: 'p1', date: '2026-06-18', amount: 7100, method: 'cash', note: '' },
    { id: 'pay3', invoiceId: 'inv3', projectId: 'p2', date: '2026-06-28', amount: 15000, method: 'bank', note: 'تحويل من حساب الشركة' },
    { id: 'pay4', invoiceId: 'inv4', projectId: 'p2', date: '2026-07-06', amount: 14000, method: 'bank', note: '' },
    { id: 'pay5', invoiceId: 'inv5', projectId: 'p3', date: '2026-07-08', amount: 6700, method: 'cash', note: '' },
    { id: 'pay6', invoiceId: 'inv6', projectId: 'p4', date: '2026-08-02', amount: 40000, method: 'bank', note: '' },
    { id: 'pay7', invoiceId: 'inv7', projectId: 'p4', date: '2026-08-25', amount: 33000, method: 'bank', note: '' },
    { id: 'pay8', invoiceId: 'inv8', projectId: 'p5', date: '2026-08-15', amount: 4000, method: 'wallet', note: '' },
    { id: 'pay9', invoiceId: 'inv9', projectId: 'p5', date: '2026-08-28', amount: 4200, method: 'cash', note: '' },
    { id: 'pay10', invoiceId: 'inv10', projectId: 'p6', date: '2026-09-04', amount: 8000, method: 'cash', note: '' },
    { id: 'pay11', invoiceId: 'inv11', projectId: 'p6', date: '2026-09-14', amount: 5000, method: 'cash', note: 'الباقي 2600 مستحق' },
    { id: 'pay12', invoiceId: 'inv12', projectId: 'p7', date: '2026-09-20', amount: 12000, method: 'cash', note: '' },
    { id: 'pay13', invoiceId: 'inv13', projectId: 'p7', date: '2026-10-06', amount: 12800, method: 'cash', note: '' },
    { id: 'pay14', invoiceId: 'inv14', projectId: 'p8', date: '2026-10-15', amount: 5100, method: 'cash', note: '' },
    { id: 'pay15', invoiceId: 'inv15', projectId: 'p9', date: '2026-11-04', amount: 20000, method: 'bank', note: '' },
    { id: 'pay16', invoiceId: 'inv16', projectId: 'p9', date: '2026-11-24', amount: 10000, method: 'bank', note: 'باقي 5000 على دفعة السطح' },
    { id: 'pay17', invoiceId: 'inv17', projectId: 'p10', date: '2026-11-10', amount: 5000, method: 'cash', note: '' },
    { id: 'pay18', invoiceId: 'inv16', projectId: 'p9', date: '2026-12-05', amount: 5000, method: 'bank', note: 'دفعة ديسمبر' },
    { id: 'pay19', invoiceId: 'inv11', projectId: 'p6', date: '2026-12-08', amount: 2600, method: 'cash', note: 'سداد الباقي' },
  ] as any[];

  const tickets = [
    { id: 'tk1', projectId: 'p2', clientId: 'c2', date: '2026-09-12', issue: 'كاميرا المدخل بتفصل بالليل', technicianId: 't2', cost: 0, status: 'done', notes: 'الباور سبلاي كان ضعيف، اتغير.' },
    { id: 'tk2', projectId: 'p4', clientId: 'c4', date: '2026-10-28', issue: 'مراجعة دورية على الأجهزة', technicianId: 't3', cost: 0, status: 'done', notes: 'تنظيف العدسات ومراجعة التسجيل.' },
    { id: 'tk3', projectId: 'p1', clientId: 'c1', date: '2026-11-18', issue: 'طلبوا إضافة كاميرا على بوابة المخزن', technicianId: 't1', cost: 1450, status: 'done', notes: 'كاميرا Hikvision 2MP + كابل.' },
    { id: 'tk4', projectId: 'p6', clientId: 'c6', date: '2026-12-09', issue: 'صوت كاميرا الانتظار واطي', technicianId: 't1', cost: 0, status: 'open', notes: 'ميعاد الزيارة 15 ديسمبر الصبح.' },
    { id: 'tk5', projectId: 'p9', clientId: 'c10', date: '2026-12-10', issue: 'كاميرا السطح مش ظاهرة على التطبيق', technicianId: 't2', cost: 0, status: 'open', notes: 'محتاج مراجعة إعدادات الـ NVR.' },
  ] as any[];

  return {
    clients: clients as any,
    quotes: quotes as any,
    projects: projects as any,
    invoices: invoices as any,
    payments: payments as any,
    tickets: tickets as any,
    technicians: [
      { id: 't1', name: 'محمد عبد الرحمن', phone: '01001234567' },
      { id: 't2', name: 'كريم السيد', phone: '01112345678' },
      { id: 't3', name: 'مصطفى الشريف', phone: '01223456789' },
    ],
    users: [
      { id: 'u1', username: 'admin', password: '', name: 'أحمد الحديدي', role: 'admin' },
      { id: 'u2', username: 'demo', password: 'Demo2026!', name: 'حساب العرض التجريبي', role: 'viewer' },
    ],
    company: {
      name: 'الحديدي للأنظمة والتركيبات',
      phone: '01000412617',
      address: 'بلقاس، الدقهلية',
      taxId: '',
      commercialReg: '',
      tagline: 'كاميرات مراقبة • تيار خفيف • سنترالات',
    },
  };
}
