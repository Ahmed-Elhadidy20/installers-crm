import { AppState } from './models';
import { seedState } from './seed';
import { addDays, daysBetween, today } from './fmt';

/**
 * وضع الديمو: أي حد بيفتح لينك الديمو بياخد النظام كامل بصلاحية مدير وبيانات جاهزة،
 * ويقدر يضيف ويعدّل ويمسح براحته — بس مفيش أي حاجة بتتكتب على السيرفر.
 *
 * كل حاجة بتتحفظ في sessionStorage (جلسة التاب بس):
 * - لو الزائر عمل تحديث للصفحة، شغله لسه موجود.
 * - أول ما يقفل التاب أو يدوس «خروج من الديمو»، البيانات بتتمسح خلاص.
 * مفيش أي كتابة على Firestore في الوضع ده، ومفيش أي حساب حقيقي بيستخدم.
 */

const MODE_KEY = 'eh-installers-demo-mode';
const STATE_KEY = 'eh-installers-demo-state';

export const DEMO_ACTOR = 'مدير (ديمو)';

export interface DemoSnapshot {
  state: AppState;
  audit?: unknown[];
}

function session(): Storage | null {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage;
  } catch {
    return null;
  }
}

export function isDemoSession(): boolean {
  try {
    return session()?.getItem(MODE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setDemoSession(on: boolean): void {
  const s = session();
  if (!s) return;
  try {
    if (on) s.setItem(MODE_KEY, '1');
    else s.removeItem(MODE_KEY);
  } catch {
    /* ignore */
  }
}

/** بيتنفذ قبل أول شاشة: #/demo أو ?demo=1 في أي لينك بيدخل وضع الديمو */
export function enterDemoIfRequested(): void {
  if (typeof window === 'undefined') return;
  const href = window.location.href;
  const url = new URL(href);
  const hash = url.hash || '';
  const wantsDemo = url.searchParams.get('demo') === '1' || /^#?\/?demo(\/|\?|$)/.test(hash);
  if (!wantsDemo) return;
  setDemoSession(true);
  // اللينك نفسه بيتساب زي ما هو: راوت /demo هو اللي بينقل للوحة بعد ما يفتح الجلسة
  if (url.searchParams.has('demo')) {
    url.searchParams.delete('demo');
    window.history.replaceState(null, '', url.pathname + (url.search ? url.search : '') + url.hash);
  }
}

export function readDemoSnapshot(): DemoSnapshot | null {
  try {
    const raw = session()?.getItem(STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DemoSnapshot;
    if (!parsed || !parsed.state || !Array.isArray(parsed.state.clients)) return null;
    return { state: parsed.state, audit: Array.isArray(parsed.audit) ? parsed.audit : [] };
  } catch {
    return null;
  }
}

let writeTimer: ReturnType<typeof setTimeout> | null = null;

/** بنكتب بعد لحظة هدوء عشان الكتابة السريعة ما تبطّئش الواجهة */
export function writeDemoSnapshot(snap: DemoSnapshot): void {
  if (writeTimer) clearTimeout(writeTimer);
  writeTimer = setTimeout(() => {
    writeTimer = null;
    try {
      session()?.setItem(STATE_KEY, JSON.stringify(snap));
    } catch {
      /* لو مساحة الجلسة اتملت، الديمو بيكمل في الذاكرة عادي */
    }
  }, 250);
}

export function clearDemoSession(): void {
  const s = session();
  if (!s) return;
  try {
    s.removeItem(STATE_KEY);
    s.removeItem(MODE_KEY);
  } catch {
    /* ignore */
  }
}

// ---------- بيانات الديمو ----------

const DATE_KEYS = ['date', 'createdAt', 'validUntil', 'installDate'];
/** التواريخ اللي بتحصل فعلًا (مش تواريخ مستقبلية زي صلاحية العرض) — بنزحزح على أساسها */
const PAST_KEYS = ['date', 'createdAt'];

/** أحدث تاريخ حصل في البيانات — بنعرف بيه الديمو متأخر كام يوم عن النهاردة */
function newestDate(s: AppState): string {
  let max = '';
  const scan = (obj: any) => {
    if (!obj || typeof obj !== 'object') return;
    PAST_KEYS.forEach(k => {
      const v = obj[k];
      if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && v > max) max = v;
    });
  };
  (['clients', 'quotes', 'projects', 'invoices', 'payments', 'tickets'] as const).forEach(c => {
    ((s as any)[c] as any[]).forEach(scan);
  });
  return max;
}

/** بنزحزح تواريخ البيانات كلها مع بعض، فالديمو بيفضل شكله «شغال دلوقتي» مهما كان اليوم */
function shiftDates(s: AppState, days: number): AppState {
  if (!days) return s;
  const now = today();
  const move = (obj: any) => {
    DATE_KEYS.forEach(k => {
      const v = obj[k];
      if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
        const moved = addDays(v, days);
        // مفيش دفعة أو تركيب بتاريخ في المستقبل في الديمو
        obj[k] = moved > now ? now : moved;
      }
    });
  };
  (['clients', 'quotes', 'projects', 'invoices', 'payments', 'tickets'] as const).forEach(c => {
    ((s as any)[c] as any[]).forEach(move);
  });
  return s;
}

/**
 * نسخة الديمو: نفس بيانات الشركة التجريبية، متزحزحة للنهاردة، وشركة باسم وهمي،
 * وكام حاجة حديثة (تركيب مجدول بكرة، عرض مستني رد، دفعة النهاردة) عشان أول شاشة تبان شغالة.
 */
export function demoSeedState(): AppState {
  const s = shiftDates(seedState(), daysBetween(newestDate(seedState()), today()));

  s.company = {
    name: 'شركة الدلتا للتركيبات',
    phone: '01000000000',
    address: 'المنصورة، الدقهلية',
    taxId: '',
    commercialReg: '',
    tagline: 'كاميرات مراقبة • تيار خفيف • سنترالات',
  };

  // تركيب مجدول بعد بكرة، وعرض مستني رد، عشان جدول التركيب والمتابعة يبقوا حيين
  const scheduled = s.projects.find(p => p.status === 'new') || s.projects[0];
  if (scheduled) {
    scheduled.status = 'scheduled';
    scheduled.installDate = addDays(today(), 2);
    scheduled.technicianId = scheduled.technicianId || s.technicians[0]?.id || '';
  }
  const waiting = s.quotes.find(q => q.status === 'draft');
  if (waiting) {
    waiting.status = 'sent';
    waiting.date = addDays(today(), -3);
    waiting.validUntil = addDays(today(), 11);
  }

  // دفعة النهاردة على مشروع لسه عليه باقي
  const open = s.projects.find(p => p.status !== 'cancelled' && p.status !== 'done');
  if (open) {
    const inv = s.invoices.find(i => i.projectId === open.id);
    s.payments.push({
      id: 'pay-demo-today', number: 'PAY-' + today().slice(0, 4) + '-020',
      invoiceId: inv?.id || '', projectId: open.id, date: today(),
      amount: 3500, method: 'cash', note: 'دفعة مقدمة',
    });
  }

  // سجل تغييرات صغير عشان صفحة السجل في الإعدادات مش فاضية
  return s;
}
