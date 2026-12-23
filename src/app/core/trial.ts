import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { doc, onSnapshot, setDoc, type Unsubscribe } from 'firebase/firestore';
import { firestore, STORE_ID } from './firebase';
import { Auth } from './auth';
import { isDemoSession } from './demo';
import { TRIAL_AUTO_START, TRIAL_DAYS, waLink } from './flags';

/**
 * حساب التجربة: 14 يوم، وبيتفتح للعميل على نسخته من النظام (مشروع Firebase بتاعه).
 * - `trialEndsAt` في مستند الشركة هو آخر يوم، وكل حسابات الشركة بتتقفل بيه مع بعض.
 * - الشركة اللي ملهاش `trialEndsAt` مش حساب تجربة، فمفيش أي قفل عليها.
 * - العدّاد بيبدأ من أول دخول للعميل (مش من لحظة إنشاء الحساب).
 * - بعد آخر يوم، الشاشات بتتقفل وتطلب منه يكمّل أو ياخد بياناته.
 */
@Injectable({ providedIn: 'root' })
export class Trial {
  private auth = inject(Auth);
  private unsub?: Unsubscribe;
  /** آخر يوم في التجربة (مللي ثانية) أو null لو مش حساب تجربة */
  readonly endsAt = signal<number | null>(null);

  readonly isTrial = computed(() => this.endsAt() !== null);

  readonly daysLeft = computed(() => {
    const end = this.endsAt();
    if (end === null) return null;
    return Math.max(0, Math.ceil((end - Date.now()) / 86400000));
  });

  readonly expired = computed(() => this.isTrial() && this.daysLeft() === 0);

  /** الشاشات مقفولة؟ */
  readonly blocked = computed(() => this.expired());

  readonly waContinue = waLink('مرحبًا أحمد، عايز أكمّل نظام شركات التركيبات بعد التجربة.');
  readonly waExtend = waLink('مرحبًا أحمد، التجربة خلصت وعايز أعرف خطوات التكميل.');
  readonly days = TRIAL_DAYS;

  constructor() {
    // بنقرا مستند الشركة أول ما يكون فيه حساب داخل — مستند واحد، مفيش أي قوائم.
    effect(() => {
      const signed = this.auth.isLoggedIn();
      if (!signed || isDemoSession()) return;
      if (this.unsub) return;
      this.unsub = onSnapshot(
        doc(firestore, `stores/${STORE_ID}`),
        (snap) => {
          const data = snap.data() ?? {};
          const v = data['trialEndsAt'];
          const ms = v && typeof v === 'object' && 'toDate' in v
            ? (v as any).toDate().getTime()
            : typeof v === 'string' ? Date.parse(v) : NaN;
          this.endsAt.set(Number.isFinite(ms) ? (ms as number) : null);
          // أول دخول لحساب تجربة: العدّاد يبدأ من هنا، مرة واحدة بس.
          if (TRIAL_AUTO_START && data['trialPending'] === true && !Number.isFinite(ms)) void this.autoStart();
        },
        () => this.endsAt.set(null),
      );
    });
  }

  /** بدء التجربة تلقائيًا في أول دخول (المدير بس هو اللي يقدر يكتب مستند الشركة). */
  private autoStarted = false;
  private async autoStart(): Promise<void> {
    if (this.autoStarted || !this.auth.isAdmin()) return;
    this.autoStarted = true;
    const end = new Date(Date.now() + TRIAL_DAYS * 86400000).toISOString();
    try {
      await setDoc(doc(firestore, `stores/${STORE_ID}`), {
        trialEndsAt: end, trialStartedAt: new Date().toISOString(), trialPending: false,
      }, { merge: true });
      this.endsAt.set(Date.parse(end));
    } catch {
      this.autoStarted = false;
    }
  }

  /** المدير بيبدأ التجربة من الإعدادات: النهاردة + 14 يوم. */
  async start(): Promise<void> {
    const end = new Date(Date.now() + TRIAL_DAYS * 86400000).toISOString();
    await setDoc(doc(firestore, `stores/${STORE_ID}`), {
      trialEndsAt: end, trialStartedAt: new Date().toISOString(), trialPending: false,
    }, { merge: true });
    this.endsAt.set(Date.parse(end));
  }

  /** إنهاء التجربة (تحويل العميل لحساب مدفوع). */
  async end(): Promise<void> {
    await setDoc(doc(firestore, `stores/${STORE_ID}`), { trialEndsAt: null, trialPending: false }, { merge: true });
    this.endsAt.set(null);
  }
}
