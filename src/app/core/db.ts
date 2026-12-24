import { Injectable, effect, signal } from '@angular/core';
import {
  collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, runTransaction, setDoc, writeBatch
} from 'firebase/firestore';
import {
  AppState, Client, Company, Invoice, Payment, Project, Quote, Role, Technician, Ticket, AppUser
} from './models';
import { seedState } from './seed';
import { demoSeedState, isDemoSession, readDemoSnapshot, writeDemoSnapshot } from './demo';
import { firestore, STORE_ID, DEMO_UID } from './firebase';

export interface SaveFailure { label: string; code: string; at: string; }
export interface RemovedProject { project?: Project; invoices: Invoice[]; payments: Payment[]; tickets: Ticket[]; }

/** One change to the data: who did it, when, and what it was before and after. */
export interface AuditEntry {
  id: string; at: string; who: string; col: string; docId: string;
  action: 'create' | 'update' | 'delete'; changed: string[]; before?: any; after?: any;
}

/** Something the app failed at, kept so the person running it can see it happened. */
export interface AppErrorLog { id: string; at: string; message: string; stack: string; url: string; who: string; }

/** A snapshot of the whole store, kept inside the store itself. */
export interface BackupMeta { id: string; at: string; bytes: number; counts: Record<string, number>; total: number; }

/** One line per wipe: when, who, and how many documents of each kind went. */
export interface WipeEntry { at: string; by: string; counts: Record<string, number>; total: number; }

const COLS = ['clients', 'quotes', 'projects', 'invoices', 'payments', 'tickets', 'technicians'] as const;
type Col = (typeof COLS)[number];

export function emptyState(): AppState {
  return {
    clients: [], quotes: [], projects: [], invoices: [], payments: [], tickets: [], technicians: [],
    users: [], company: { name: 'شركتي للتركيبات', phone: '', address: '', taxId: '', commercialReg: '', tagline: 'كاميرات مراقبة • تيار خفيف • سنترالات' },
  };
}

@Injectable({ providedIn: 'root' })
export class Db {
  readonly state = signal<AppState>(emptyState());
  readonly readOnly = signal(true);
  readonly ready = signal(false);
  readonly loadError = signal('');
  readonly storeId = STORE_ID;
  /** وضع الديمو: النظام كامل بصلاحية مدير، والبيانات في الذاكرة/الجلسة بس — مفيش أي كتابة على السيرفر. */
  demo = isDemoSession();
  /** نسخ الديمو في الذاكرة، عشان «استرجاع» يشتغل في نفس الجلسة. */
  private demoBackups = new Map<string, string>();
  /** Documents written here that Firestore has not confirmed yet. */
  readonly unsynced = signal(0);
  /** What to tell the user when a save did not go through. Empty when all is well. */
  readonly saveError = signal('');
  /** The last few failed saves, newest last, for the banner's details line. */
  readonly failures = signal<SaveFailure[]>([]);
  readonly online = signal(typeof navigator === 'undefined' ? true : navigator.onLine);
  readonly wipeLog = signal<WipeEntry[]>([]);
  readonly backups = signal<BackupMeta[]>([]);
  readonly errors = signal<AppErrorLog[]>([]);
  readonly audit = signal<AuditEntry[]>([]);
  /** Set by Auth after sign-in so every change carries a name. */
  actor = '';
  readonly backupMsg = signal('');
  private started = false;
  private uid = '';
  private retryQueue: { label: string; run: () => Promise<void>; tries: number }[] = [];
  private retryTimer: any = null;
  private pendingPerCol = new Map<string, number>();
  private blocks: Map<string, { start: number; end: number; used: number }> | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => { this.online.set(true); void this.retryNow(); });
      window.addEventListener('offline', () => this.online.set(false));
    }
  }

  // ---------- saving, and what the user sees when a save fails ----------
  /**
   * Every write goes through here. A failure is never swallowed: it becomes a
   * message in the banner, and a network failure is retried on its own with a
   * growing delay until it lands.
   */
  private async write(label: string, run: () => Promise<void>) {
    // في الديمو مفيش أي كتابة على السيرفر: الحالة في الذاكرة والجلسة بس.
    if (this.demo) return;
    try {
      await run();
      if (!this.retryQueue.length) this.saveError.set('');
    } catch (e: any) {
      this.handleFailure(label, e, run);
    }
  }

  private handleFailure(label: string, e: any, run: () => Promise<void>) {
    const code = String(e?.code || 'unknown').replace('firestore/', '');
    this.failures.update(list => [...list.slice(-9), { label, code, at: new Date().toISOString() }]);
    if (this.isTransient(code)) {
      this.saveError.set('مش قادر أوصل للسحابة دلوقتي — بحاول تاني تلقائي (' + label + ')');
      this.enqueue(label, run);
    } else {
      this.saveError.set('السحابة رفضت الحفظ (' + label + '): ' + this.explain(code));
    }
  }

  private isTransient(code: string) {
    return /unavailable|deadline|network|aborted|internal|resource-exhausted|cancelled/.test(code);
  }

  private explain(code: string) {
    if (/permission-denied/.test(code)) return 'الحساب ده مش مسموح له يكتب';
    if (/unauthenticated/.test(code)) return 'الجلسة انتهت — سجّل دخول تاني';
    if (/invalid-argument/.test(code)) return 'فيه بيانات مش صحيحة';
    if (/not-found/.test(code)) return 'المستند مش موجود';
    return code;
  }

  private enqueue(label: string, run: () => Promise<void>) {
    this.retryQueue.push({ label, run, tries: 0 });
    this.scheduleRetry();
  }

  private scheduleRetry() {
    if (this.retryTimer || !this.retryQueue.length) return;
    const tries = Math.max(...this.retryQueue.map(q => q.tries));
    const delay = Math.min(30000, 2000 * Math.pow(2, tries));
    this.retryTimer = setTimeout(() => { this.retryTimer = null; void this.retryNow(); }, delay);
  }

  /** "إعادة المحاولة" in the banner, and the browser's own online event. */
  async retryNow() {
    if (this.retryTimer) { clearTimeout(this.retryTimer); this.retryTimer = null; }
    const queue = this.retryQueue;
    this.retryQueue = [];
    for (const item of queue) {
      try { await item.run(); }
      catch (e: any) {
        const code = String(e?.code || '').replace('firestore/', '');
        if (this.isTransient(code)) this.retryQueue.push({ ...item, tries: item.tries + 1 });
        else this.handleFailure(item.label, e, item.run);
      }
    }
    if (!this.retryQueue.length) this.saveError.set('');
    else this.scheduleRetry();
  }

  private notePending(col: string, pending: number) {
    this.pendingPerCol.set(col, pending);
    let total = 0;
    this.pendingPerCol.forEach(v => { total += v; });
    this.unsynced.set(total);
  }

  private labelFor(col: Col) {
    const map: Record<string, string> = {
      clients: 'عميل', quotes: 'عرض سعر', projects: 'مشروع', invoices: 'فاتورة',
      payments: 'دفعة', tickets: 'تذكرة صيانة', technicians: 'فني',
    };
    return map[col] || col;
  }

  private path(col: string) { return `stores/${this.storeId}/${col}`; }
  private meta(docId: string) { return doc(firestore, `stores/${this.storeId}/meta/${docId}`); }

  async start(uid: string) {
    this.uid = uid;
    if (this.started) return;
    // الجلسة ممكن تكون اتفتحت بعد ما الخدمة اتعملت (لينك /demo)، فبنقراها تاني هنا.
    this.demo = this.demo || isDemoSession();
    if (this.demo) {
      const snap = readDemoSnapshot();
      this.state.set(snap?.state ?? demoSeedState());
      this.audit.set((snap?.audit as AuditEntry[]) || []);
      this.ready.set(true);
      this.started = true;
      return;
    }
    this.started = true;
    this.loadError.set('');

    try {
      const snapshots = await Promise.all(COLS.map(c => getDocs(collection(firestore, this.path(c)))));
      const next: AppState = emptyState();
      COLS.forEach((c, i) => {
        (next as any)[c] = snapshots[i].docs.map(d => ({ id: d.id, ...d.data() }));
      });

      const [companySnap, staffSnap, wipeSnap] = await Promise.all([
        getDoc(this.meta('company')), getDoc(this.meta('staff')), getDoc(this.meta('wipeLog')),
      ]);
      if (companySnap.exists()) next.company = companySnap.data() as Company;
      if (staffSnap.exists()) next.users = (staffSnap.data()?.['list'] || []) as AppUser[];
      if (wipeSnap.exists()) this.wipeLog.set((wipeSnap.data()?.['list'] || []) as WipeEntry[]);
      await this.loadBackups();

      this.state.set(next);
      this.ready.set(true);
      this.subscribe();
    } catch (e: any) {
      const code = String(e?.code || '');
      this.loadError.set(code.includes('permission-denied')
        ? 'مفيش صلاحية قراءة البيانات من السحابة. قواعد Firestore محتاجة تتفعّل، أو الحساب ده مش عضو في الشركة.'
        : 'مش قادر أحمّل البيانات من السحابة (' + (code.replace('firestore/', '') || 'خطأ في الاتصال') + '). اتأكد من النت وحدّث الصفحة.');
      this.ready.set(true);
      console.error(e);
    }
  }

  private subscribe() {
    COLS.forEach(c => {
      onSnapshot(collection(firestore, this.path(c)), snap => {
        const items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        this.state.update(s => ({ ...s, [c]: items }) as AppState);
        this.notePending(c, snap.docs.filter(d => d.metadata.hasPendingWrites).length);
      });
    });
    onSnapshot(this.meta('company'), snap => {
      if (snap.exists()) this.state.update(s => ({ ...s, company: snap.data() as Company }));
    });
    onSnapshot(this.meta('staff'), snap => {
      if (snap.exists()) this.state.update(s => ({ ...s, users: (snap.data()?.['list'] || []) as AppUser[] }));
    });
  }

  /** Demo data only ever arrives because someone asked for it in the settings page. */
  async seedDemo() {
    if (this.demo) { this.state.set(demoSeedState()); this.saveDemo(); return; }
    await this.seedToFirestore();
  }

  private async seedToFirestore() {
    const seed = seedState();
    // مستند الشركة لو مش موجود، يبقى دي نسخة عميل جديدة: بنحط علامة تجربة، والعدّاد
    // بيبدأ من أول دخول للعميل (Trial.autoStart). الشركة الموجودة أصلاً مش بتتلمس.
    let freshStore = false;
    try {
      freshStore = !(await getDoc(doc(firestore, `stores/${this.storeId}`))).exists();
    } catch {
      freshStore = false;
    }
    const batch = writeBatch(firestore);
    COLS.forEach(c => {
      (seed as any)[c].forEach((item: any) => batch.set(doc(firestore, `${this.path(c)}/${item.id}`), item));
    });
    batch.set(doc(firestore, `stores/${this.storeId}`), {
      name: seed.company.name,
      members: { [this.uid]: 'admin', [DEMO_UID]: 'viewer' },
      createdAt: new Date().toISOString(),
      ...(freshStore ? { trialPending: true } : {}),
    }, { merge: true });
    batch.set(this.meta('company'), seed.company);
    batch.set(this.meta('staff'), {
      list: seed.users.map(u => ({ id: u.id, username: u.username, name: u.name, role: u.role })),
    });
    await batch.commit();
    const [snaps, companySnap, staffSnap] = await Promise.all([
      Promise.all(COLS.map(c => getDocs(collection(firestore, this.path(c))))),
      getDoc(this.meta('company')), getDoc(this.meta('staff')),
    ]);
    const next = emptyState();
    COLS.forEach((c, i) => { (next as any)[c] = snaps[i].docs.map(d => ({ id: d.id, ...d.data() })); });
    if (companySnap.exists()) next.company = companySnap.data() as Company;
    if (staffSnap.exists()) next.users = (staffSnap.data()?.['list'] || []) as AppUser[];
    this.state.set(next);
    this.ready.set(true);
    this.subscribe();
  }

  // ---------- helpers ----------
  private id(prefix: string): string {
    return prefix + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }
  /**
   * Numbers come from a block of numbers this device reserves on the server. Two
   * devices can never share a number, online or offline: whoever reserves first owns
   * that block, and a device that runs out offline asks for a new block when it is back.
   */
  private async nextNumber(prefix: 'Q' | 'P' | 'INV' | 'PAY'): Promise<string> {
    const year = new Date().getFullYear();
    const key = `${prefix}-${year}`;
    // الديمو على جهاز واحد بس: الأرقام بتتاخد من اللي ظاهر قدامه.
    if (this.demo) return `${prefix}-${year}-${String(this.localMax(key) + 1).padStart(3, '0')}`;
    const n = await this.takeFromBlock(key);
    if (n) return `${prefix}-${year}-${String(n).padStart(3, '0')}`;
    // No reserved block and no network. Guessing from what this device can see could
    // hand out a number another device already printed, so the number carries this
    // device's own tag: INV-2026-058-4F can never collide with INV-2026-058-9C.
    return `${prefix}-${year}-${String(this.localMax(key) + 1).padStart(3, '0')}-${this.deviceTag()}`;
  }

  /** Pulls the next number out of this device's reserved block, reserving one if needed. */
  private async takeFromBlock(key: string): Promise<number | null> {
    const store = this.blockStore();
    const cached = store.get(key);
    if (cached && cached.used < cached.end) {
      cached.used += 1;
      store.set(key, cached);
      this.saveBlocks();
      return cached.used;
    }
    const reserved = await this.reserveBlock(key);
    if (!reserved) return null;
    const fresh = { start: reserved.start, end: reserved.end, used: reserved.start };
    store.set(key, fresh);
    this.saveBlocks();
    return fresh.used;
  }

  private blockStore(): Map<string, { start: number; end: number; used: number }> {
    if (!this.blocks) {
      this.blocks = new Map();
      try {
        const raw = localStorage.getItem('num-blocks');
        if (raw) JSON.parse(raw).forEach(([k, v]: [string, any]) => this.blocks!.set(k, v));
      } catch { /* a browser without storage just reserves more often */ }
    }
    return this.blocks;
  }

  private saveBlocks() {
    try {
      localStorage.setItem('num-blocks', JSON.stringify([...this.blockStore().entries()]));
    } catch { /* ignore */ }
  }

  /** Reserves 50 numbers at once, so one device never hands out another device's number. */
  private async reserveBlock(key: string): Promise<{ start: number; end: number } | null> {
    if (this.demo) return null;
    try {
      const ref = this.meta('counters');
      return await runTransaction(firestore, async tx => {
        const snap = await tx.get(ref);
        const current = Number((snap.data() as any)?.[key] || 0);
        const start = Math.max(current, this.localMax(key)) + 1;
        const end = start + 49;
        tx.set(ref, { [key]: end }, { merge: true });
        return { start, end };
      });
    } catch {
      return null;
    }
  }

  /** A short tag for this device, only ever used when numbering has no server to ask. */
  private deviceTag() {
    try {
      let tag = localStorage.getItem('device-tag');
      if (!tag) {
        tag = Math.random().toString(36).slice(2, 4).toUpperCase();
        localStorage.setItem('device-tag', tag);
      }
      return tag;
    } catch {
      return 'XX';
    }
  }

  private localMax(key: string) {
    const prefix = key.split('-')[0];
    const list: { number?: string }[] = prefix === 'Q' ? this.state().quotes
      : prefix === 'P' ? this.state().projects
      : prefix === 'INV' ? this.state().invoices
      : this.state().payments;
    const nums = list.map(x => Number((x.number || '').split('-').pop())).filter(v => !isNaN(v)) as number[];
    return nums.length ? Math.max(...nums) : 0;
  }

  /** Money that came from a form: NaN, negatives and blanks are not amounts. */
  static amount(v: any): number {
    const n = Number(v);
    return isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0;
  }

  static isDate(v: string): boolean {
    if (!v) return false;
    const d = new Date(v + 'T00:00:00');
    return !isNaN(d.getTime()) && /^\d{4}-\d{2}-\d{2}$/.test(v);
  }
  private put(col: Col, item: any) {
    const before = ((this.state() as any)[col] as any[]).find(x => x.id === item.id);
    this.logAudit(col, item.id, before ? 'update' : 'create', before, item);
    void this.write(this.labelFor(col), () => setDoc(doc(firestore, `${this.path(col)}/${item.id}`), item));
    this.state.update(s => {
      const arr = (s as any)[col] as any[];
      const exists = arr.some(x => x.id === item.id);
      return { ...s, [col]: exists ? arr.map(x => (x.id === item.id ? item : x)) : [item, ...arr] } as AppState;
    });
    this.saveDemo();
  }
  private remove(col: Col, id: string) {
    const before = ((this.state() as any)[col] as any[]).find(x => x.id === id);
    this.logAudit(col, id, 'delete', before, null);
    void this.write('مسح ' + this.labelFor(col), () => deleteDoc(doc(firestore, `${this.path(col)}/${id}`)));
    this.state.update(s => ({ ...s, [col]: ((s as any)[col] as any[]).filter(x => x.id !== id) }) as AppState);
    this.saveDemo();
  }

  /** في الديمو: بنحفظ الحالة في جلسة التاب بس، عشان التحديث ما يضيّعش شغل الزائر. */
  private saveDemo() {
    if (!this.demo) return;
    writeDemoSnapshot({ state: this.state(), audit: this.audit() });
  }

  // ---------- clients ----------
  saveClient(c: Partial<Client> & { id?: string }): Client {
    const current = c.id ? this.state().clients.find(x => x.id === c.id) : undefined;
    const saved: Client = current
      ? { ...current, ...c } as Client
      : {
          id: this.id('c'), name: c.name || '', phone: c.phone || '', address: c.address || '',
          source: c.source || 'whatsapp', notes: c.notes || '', createdAt: new Date().toISOString().slice(0, 10),
        };
    this.put('clients', saved);
    return saved;
  }
  deleteClient(id: string) { this.remove('clients', id); }

  // ---------- quotes ----------
  async newQuote(clientId = ''): Promise<Quote> {
    return {
      id: this.id('q'), number: await this.nextNumber('Q'), clientId,
      date: new Date().toISOString().slice(0, 10), validUntil: '', items: [],
      discount: 0, status: 'draft', notes: '', createdAt: new Date().toISOString().slice(0, 10),
    };
  }
  saveQuote(q: Quote) { this.put('quotes', q); }
  setQuoteStatus(id: string, status: Quote['status']) {
    const q = this.state().quotes.find(x => x.id === id);
    if (q) this.put('quotes', { ...q, status });
  }
  deleteQuote(id: string) { this.remove('quotes', id); }

  // ---------- projects ----------
  async convertQuote(q: Quote, warrantyMonths = 12, technicianId = ''): Promise<Project> {
    const client = this.state().clients.find(c => c.id === q.clientId);
    const project: Project = {
      id: this.id('p'), number: await this.nextNumber('P'), clientId: q.clientId, quoteId: q.id,
      title: 'مشروع ' + (client?.name || q.number),
      value: q.items.reduce((t, i) => t + i.qty * i.price, 0) - (q.discount || 0),
      status: 'new', installDate: '', technicianId, siteNotes: '', warrantyMonths,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    this.put('quotes', { ...q, status: 'accepted' });
    this.put('projects', project);
    return project;
  }
  saveProject(p: Project) { this.put('projects', p); }
  async addProject(p: Partial<Project> & { clientId: string; title: string; value: number }): Promise<Project> {
    const project: Project = {
      id: this.id('p'), number: await this.nextNumber('P'), clientId: p.clientId, quoteId: p.quoteId || '',
      title: p.title, value: p.value, status: p.status || 'new', installDate: p.installDate || '',
      technicianId: p.technicianId || '', siteNotes: p.siteNotes || '', warrantyMonths: p.warrantyMonths ?? 12,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    this.put('projects', project);
    return project;
  }
  /**
   * Deleting a project takes its invoices, payments and tickets with it. The removed
   * documents come back so the page can offer one undo instead of a one-way door.
   */
  deleteProject(id: string): RemovedProject {
    const project = this.state().projects.find(p => p.id === id);
    const invoices = this.state().invoices.filter(i => i.projectId === id);
    const payments = this.state().payments.filter(p => p.projectId === id);
    const tickets = this.state().tickets.filter(t => t.projectId === id);
    if (project) this.remove('projects', id);
    invoices.forEach(i => this.remove('invoices', i.id));
    payments.forEach(p => this.remove('payments', p.id));
    tickets.forEach(t => this.remove('tickets', t.id));
    return { project, invoices, payments, tickets };
  }

  undoDeleteProject(bundle: RemovedProject) {
    if (bundle.project) this.put('projects', bundle.project);
    bundle.invoices.forEach(i => this.put('invoices', i));
    bundle.payments.forEach(p => this.put('payments', p));
    bundle.tickets.forEach(t => this.put('tickets', t));
  }

  // ---------- invoices & payments ----------
  async addInvoice(projectId: string, amount: number, note = '', date = ''): Promise<Invoice> {
    const project = this.state().projects.find(p => p.id === projectId);
    const inv: Invoice = {
      id: this.id('inv'), number: await this.nextNumber('INV'), projectId,
      clientId: project?.clientId || '', date: date || new Date().toISOString().slice(0, 10), amount, note,
    };
    this.put('invoices', inv);
    return inv;
  }
  async addPayment(invoiceId: string, amount: number, method: Payment['method'], note = '', date = ''): Promise<Payment> {
    const inv = this.state().invoices.find(i => i.id === invoiceId);
    const pay: Payment = {
      id: this.id('pay'), number: await this.nextNumber('PAY'), invoiceId, projectId: inv?.projectId || '',
      date: date || new Date().toISOString().slice(0, 10), amount, method, note,
    };
    this.put('payments', pay);
    return pay;
  }
  deletePayment(id: string) { this.remove('payments', id); }

  // ---------- tickets ----------
  saveTicket(t: Partial<Ticket> & { projectId: string }): Ticket {
    const current = t.id ? this.state().tickets.find(x => x.id === t.id) : undefined;
    const project = this.state().projects.find(p => p.id === t.projectId);
    const saved: Ticket = current
      ? { ...current, ...t } as Ticket
      : {
          id: this.id('tk'), projectId: t.projectId, clientId: project?.clientId || '',
          date: t.date || new Date().toISOString().slice(0, 10), issue: t.issue || '',
          technicianId: t.technicianId || '', cost: t.cost || 0, status: t.status || 'open', notes: t.notes || '',
        };
    this.put('tickets', saved);
    return saved;
  }
  deleteTicket(id: string) { this.remove('tickets', id); }

  // ---------- error log ----------
  /**
   * Errors go into the store itself, so there is something to look at when a client says
   * "it doesn't work" — no paid monitoring service, no extra account.
   */
  async logError(message: string, stack: string, who = '') {
    if (this.demo) return;
    try {
      const payload = {
        at: new Date().toISOString(),
        message: String(message || '').slice(0, 500),
        stack: String(stack || '').slice(0, 4000),
        url: (typeof location !== 'undefined' ? location.hash || location.pathname : '').slice(0, 300),
        who: String(who || '').slice(0, 120),
      };
      await setDoc(doc(collection(firestore, `errorlog/${this.storeId}`)), payload);
    } catch {
      // If even this fails there is nothing useful left to do; never break the page for it.
    }
  }

  async loadErrors() {
    if (this.demo) { this.errors.set([]); return; }
    try {
      const snap = await getDocs(collection(firestore, `errorlog/${this.storeId}`));
      const list = snap.docs
        .map(d => ({ id: d.id, ...(d.data() as any) }) as AppErrorLog)
        .sort((a, b) => (b.at || '').localeCompare(a.at || ''))
        .slice(0, 50);
      this.errors.set(list);
    } catch {
      this.errors.set([]);
    }
  }

  // ---------- backups ----------
  private backupsCol() { return collection(firestore, `stores/${this.storeId}/backups`); }

  async loadBackups() {
    if (this.demo) return;
    try {
      const snap = await getDocs(this.backupsCol());
      const list = snap.docs
        .map(d => ({ id: d.id, ...(d.data() as any) }) as BackupMeta)
        .sort((a, b) => (b.at || '').localeCompare(a.at || ''));
      this.backups.set(list);
    } catch {
      this.backups.set([]);
    }
  }

  /**
   * A snapshot lives inside the store, so restoring never needs an outside service.
   * Firestore caps a document at 1 MB, so an oversized store is skipped with a message
   * instead of failing halfway.
   */
  async makeBackup(reason = 'يدوي'): Promise<BackupMeta | null> {
    const payload = JSON.stringify({ ...this.state(), savedAt: new Date().toISOString(), reason });
    if (this.demo) {
      const bytes = new Blob([payload]).size;
      const counts = this.counts();
      const total = Object.values(counts).reduce((a, b) => a + b, 0);
      const at = new Date().toISOString();
      const id = at.replace(/[:.]/g, '-');
      const meta: BackupMeta = { id, at, bytes, counts, total };
      this.demoBackups.set(id, payload);
      this.backups.update(list => [meta, ...list].slice(0, 14));
      this.backupMsg.set('نسخة ديمو (' + total + ' مستند) — بتتشال مع قفل الصفحة');
      return meta;
    }
    const bytes = new Blob([payload]).size;
    if (bytes > 800_000) {
      this.backupMsg.set('البيانات كبيرة على نسخة داخلية (' + Math.round(bytes / 1024) + 'KB) — نزّل نسخة JSON بدل كده.');
      return null;
    }
    const counts = this.counts();
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    const at = new Date().toISOString();
    const id = at.replace(/[:.]/g, '-');
    const meta: BackupMeta = { id, at, bytes, counts, total };
    await this.write('نسخة احتياطية', () => setDoc(doc(this.backupsCol(), id), { ...meta, payload }));
    const sorted = [meta, ...this.backups()].sort((a, b) => b.at.localeCompare(a.at));
    for (const old of sorted.slice(14)) {
      await this.write('نسخة احتياطية', () => deleteDoc(doc(this.backupsCol(), old.id)));
    }
    this.backups.set(sorted.slice(0, 14));
    return meta;
  }

  /** Runs at most once a day, when an admin opens the app. */
  async autoBackup() {
    if (this.demo) return;
    const last = this.backups()[0];
    if (last) {
      const ageHours = (Date.now() - new Date(last.at).getTime()) / 36e5;
      if (ageHours < 24) return;
    }
    const meta = await this.makeBackup('تلقائي');
    if (meta) this.backupMsg.set('اتعملت نسخة احتياطية تلقائية (' + meta.total + ' مستند)');
  }

  async restoreBackup(id: string): Promise<string> {
    if (this.demo) {
      const raw = this.demoBackups.get(id);
      if (!raw) return 'النسخة مش موجودة';
      try {
        const parsed = JSON.parse(raw) as AppState;
        if (!parsed.clients) return 'النسخة تالفة';
        const next = emptyState();
        COLS.forEach(c => { (next as any)[c] = (parsed as any)[c] || []; });
        if (parsed.company) next.company = parsed.company;
        if (parsed.users) next.users = parsed.users;
        this.state.set(next);
        this.saveDemo();
        return '';
      } catch {
        return 'الاسترجاع فشل';
      }
    }
    try {
      const snap = await getDoc(doc(this.backupsCol(), id));
      if (!snap.exists()) return 'النسخة مش موجودة';
      const parsed = JSON.parse(String((snap.data() as any)?.['payload'] || '{}')) as AppState;
      if (!parsed.clients) return 'النسخة تالفة';
      // Restoring means "the store looks like this snapshot": anything created after it
      // has to go, or the rollback quietly keeps the mistake it was meant to undo.
      const batch = writeBatch(firestore);
      COLS.forEach(c => ((parsed as any)[c] || []).forEach((item: any) => batch.set(doc(firestore, `${this.path(c)}/${item.id}`), item)));
      COLS.forEach(c => {
        const keep = new Set(((parsed as any)[c] || []).map((item: any) => item.id));
        ((this.state() as any)[c] as any[]).forEach(item => { if (!keep.has(item.id)) batch.delete(doc(firestore, `${this.path(c)}/${item.id}`)); });
      });
      if (parsed.company) batch.set(this.meta('company'), parsed.company);
      await this.write('استرجاع نسخة', () => batch.commit());
      const next = emptyState();
      COLS.forEach(c => { (next as any)[c] = (parsed as any)[c] || []; });
      if (parsed.company) next.company = parsed.company;
      this.state.set(next);
      return '';
    } catch (e: any) {
      return 'الاسترجاع فشل: ' + (e?.message || 'خطأ');
    }
  }

  /** Rows from a CSV exported by Excel: the client list is what people bring with them. */
  async importClients(rows: { name: string; phone: string; address: string; source: string; notes: string }[]): Promise<number> {
    let added = 0;
    for (const row of rows) {
      if (!row.name.trim()) continue;
      this.saveClient({ name: row.name.trim(), phone: row.phone.trim(), address: row.address.trim(), source: (row.source || 'other') as any, notes: row.notes.trim() });
      added++;
      if (added % 20 === 0) await new Promise(r => setTimeout(r, 50));
    }
    return added;
  }

  // ---------- change log ----------
  private logAudit(col: string, docId: string, action: AuditEntry['action'], before: any, after: any) {
    const changed = action === 'update'
      ? Object.keys(after || {}).filter(k => JSON.stringify((before || {})[k]) !== JSON.stringify((after || {})[k]))
      : [];
    const entry: AuditEntry = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      at: new Date().toISOString(),
      who: this.actor || 'غير معروف',
      col, docId, action, changed,
      before: this.trimForLog(before), after: this.trimForLog(after),
    };
    if (!this.demo) void setDoc(doc(collection(firestore, `stores/${this.storeId}/audit`)), {
      at: entry.at, who: entry.who, col: entry.col, docId: entry.docId,
      action: entry.action, changed: entry.changed, before: entry.before, after: entry.after,
    }).catch(() => undefined);
    this.audit.update(list => [entry, ...list].slice(0, 200));
  }

  private trimForLog(obj: any) {
    if (!obj) return null;
    const copy: any = {};
    Object.keys(obj).forEach(k => {
      const v = obj[k];
      copy[k] = typeof v === 'string' ? v.slice(0, 300) : v;
    });
    return copy;
  }

  async loadAudit() {
    if (this.demo) return;
    try {
      const snap = await getDocs(collection(firestore, `stores/${this.storeId}/audit`));
      const list = snap.docs
        .map(d => ({ id: d.id, ...(d.data() as any) }) as AuditEntry)
        .sort((a, b) => (b.at || '').localeCompare(a.at || ''))
        .slice(0, 200);
      this.audit.set(list);
    } catch {
      this.audit.set([]);
    }
  }

  // ---------- members ----------
  /**
   * The members map on the store document is what the security rules read, so a role
   * change here is a real permission change, not just a label in the app.
   */
  async setMember(uid: string, role: Role | null) {
    if (this.demo) return;
    const ref = doc(firestore, `stores/${this.storeId}`);
    const snap = await getDoc(ref);
    const members = { ...((snap.data()?.['members'] || {}) as Record<string, string>) };
    if (role) members[uid] = role; else delete members[uid];
    await this.write('أعضاء الفريق', () => setDoc(ref, { members }, { merge: true }));
  }

  // ---------- settings ----------
  saveCompany(c: Company) {
    void this.write('بيانات الشركة', () => setDoc(this.meta('company'), c));
    this.state.update(s => ({ ...s, company: c }));
    this.saveDemo();
  }
  saveTechnician(t: Partial<Technician> & { id?: string }) {
    const current = t.id ? this.state().technicians.find(x => x.id === t.id) : undefined;
    const saved: Technician = current
      ? { ...current, ...t } as Technician
      : { id: this.id('t'), name: t.name || '', phone: t.phone || '' };
    this.put('technicians', saved);
  }
  deleteTechnician(id: string) { this.remove('technicians', id); }

  saveUser(u: Partial<AppUser> & { id?: string }) {
    const current = u.id ? this.state().users.find(x => x.id === u.id) : undefined;
    const saved: AppUser = current
      ? { ...current, ...u } as AppUser
      : { id: this.id('u'), username: (u.username || '').toLowerCase(), name: u.name || '', role: u.role || 'viewer', password: '' };
    const list = [...this.state().users.filter(x => x.id !== saved.id), saved];
    void this.write('عضو الفريق', () => setDoc(this.meta('staff'), { list }));
    this.state.update(s => ({ ...s, users: list }));
    this.saveDemo();
  }
  deleteUser(id: string) {
    const list = this.state().users.filter(u => u.id !== id);
    void this.write('عضو الفريق', () => setDoc(this.meta('staff'), { list }));
    this.state.update(s => ({ ...s, users: list }));
    this.saveDemo();
  }

  async resetDemo() {
    if (this.demo) { this.state.set(demoSeedState()); this.saveDemo(); return; }
    const seed = seedState();
    const batch = writeBatch(firestore);
    COLS.forEach(c => { (seed as any)[c].forEach((item: any) => batch.set(doc(firestore, `${this.path(c)}/${item.id}`), item)); });
    batch.set(this.meta('company'), seed.company);
    await this.write('بيانات العرض', () => batch.commit());
  }

  /** The collections that hold a company's own records. Wiping the site empties these. */
  static readonly WORK_COLS = ['clients', 'quotes', 'projects', 'invoices', 'payments', 'tickets'] as const;

  counts() {
    const out: Record<string, number> = {};
    Db.WORK_COLS.forEach(c => { out[c] = ((this.state() as any)[c] as any[]).length; });
    return out;
  }

  /**
   * Wipes the company's records and keeps its setup: company details, logo, tax numbers,
   * team members, technicians. It writes a line to the wipe log so nobody has to guess
   * later what happened, and the caller is expected to have taken a backup first.
   */
  async wipeSite(by: string): Promise<WipeEntry> {
    const counts = this.counts();
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    const entry: WipeEntry = { at: new Date().toISOString(), by, counts, total };
    if (this.demo) {
      this.state.update(s => ({ ...s, clients: [], quotes: [], projects: [], invoices: [], payments: [], tickets: [] }));
      this.wipeLog.update(list => [...list.slice(-9), entry]);
      this.saveDemo();
      return entry;
    }

    const refs: any[] = [];
    Db.WORK_COLS.forEach(c => ((this.state() as any)[c] as any[]).forEach(item => refs.push(doc(firestore, `${this.path(c)}/${item.id}`))));
    for (let i = 0; i < refs.length; i += 400) {
      const batch = writeBatch(firestore);
      refs.slice(i, i + 400).forEach(ref => batch.delete(ref));
      await this.write('تصفير الموقع', () => batch.commit());
    }

    // Numbering starts again from 001 for a company that starts clean.
    await this.write('عداد الترقيم', () => setDoc(this.meta('counters'), {}, { merge: false }));
    await this.write('سجل التصفير', () => setDoc(this.meta('wipeLog'), { list: [...this.wipeLog().slice(-9), entry] }));

    this.state.update(s => ({ ...s, clients: [], quotes: [], projects: [], invoices: [], payments: [], tickets: [] }));
    this.wipeLog.update(list => [...list.slice(-9), entry]);
    return entry;
  }

  exportJson(): string { return JSON.stringify(this.state(), null, 2); }
  importJson(raw: string): boolean {
    try {
      const parsed = JSON.parse(raw) as AppState;
      if (!parsed.clients) return false;
      COLS.forEach(c => (parsed as any)[c]?.forEach((item: any) => this.put(c as Col, item)));
      if (parsed.company) this.saveCompany(parsed.company);
      return true;
    } catch { return false; }
  }
}
