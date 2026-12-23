import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Db } from '../core/db';
import { Auth } from '../core/auth';
import { Icon } from '../ui/icon';
import { Company, AppUser, Role } from '../core/models';
import { Trial } from '../core/trial';
import { TRIAL_DAYS } from '../core/flags';

@Component({
  selector: 'app-settings',
  imports: [FormsModule, Icon],
  template: `
    <div class="page-head"><div><h1>الإعدادات</h1><div class="sub">بيانات الشركة، الفنيين، وحسابات الدخول</div></div></div>

    <div class="grid grid-2" style="align-items:start">
      <div class="card card-pad stack">
        <h3>بيانات الشركة</h3>
        <div class="field"><label>اسم الشركة</label><input class="input" [(ngModel)]="company.name" [disabled]="!auth.canWrite()" /></div>
        <div class="field"><label>الوصف المختصر</label><input class="input" [(ngModel)]="company.tagline" [disabled]="!auth.canWrite()" /></div>
        <div class="grid grid-2">
          <div class="field"><label>التليفون</label><input class="input" [(ngModel)]="company.phone" dir="ltr" [disabled]="!auth.canWrite()" /></div>
          <div class="field"><label>الرقم الضريبي</label><input class="input" [(ngModel)]="company.taxId" [disabled]="!auth.canWrite()" placeholder="سيبه فاضي لو مش عندك" /></div>
        </div>
        <div class="grid grid-2">
          <div class="field"><label>السجل التجاري</label><input class="input" [(ngModel)]="company.commercialReg" [disabled]="!auth.canWrite()" placeholder="سيبه فاضي لو مش عندك" /></div>
          <div class="field"><label>العنوان</label><input class="input" [(ngModel)]="company.address" [disabled]="!auth.canWrite()" /></div>
        </div>
        <div class="hint">السجل التجاري والرقم الضريبي مش بيطلعوا في الطباعة غير لما تكتبهم. سيبهم فاضيين لو الشركة مش مسجلة.</div>
        <div class="grid grid-2">
          <div class="field"><label>ضريبة القيمة المضافة % (0 = مفيش)</label>
            <input class="input" type="number" min="0" max="100" [(ngModel)]="company.taxRate" [disabled]="!auth.canWrite()" placeholder="14" />
          </div>
          <div class="field"><label>لوجو الشركة (بيطبع على الفواتير)</label>
            <input class="input" type="file" accept="image/*" (change)="onLogo($event)" [disabled]="!auth.canWrite()" />
          </div>
        </div>
        @if (company.logo) {
          <div class="row" style="gap:10px;align-items:center">
            <img [src]="company.logo" alt="لوجو الشركة" style="height:52px;width:auto;object-fit:contain;border:1px solid var(--line);border-radius:8px;padding:4px;background:#fff" />
            @if (auth.canWrite()) { <button class="btn btn-sm btn-danger" (click)="removeLogo()">شيل اللوجو</button> }
          </div>
        }
        @if (auth.canWrite()) { <button class="btn btn-primary" (click)="saveCompany()">حفظ</button> }
      </div>

      <div class="card">
        <div class="card-head"><h3>الفنيين</h3></div>
        <div class="list">
          @for (t of db.state().technicians; track t.id) {
            <div class="list-item">
              <div class="ic"><app-icon name="users" /></div>
              <div class="t"><b>{{ t.name }}</b><span dir="ltr">{{ t.phone }}</span></div>
              @if (auth.canWrite()) { <button class="btn btn-sm btn-icon end" (click)="db.deleteTechnician(t.id)"><app-icon name="trash" /></button> }
            </div>
          }
        </div>
        @if (auth.canWrite()) {
          <div class="card-pad row wrap" style="border-top:1px solid var(--line)">
            <input class="input" style="flex:1" [(ngModel)]="techName" placeholder="اسم الفني" />
            <input class="input" style="flex:1" [(ngModel)]="techPhone" placeholder="التليفون" dir="ltr" />
            <button class="btn" (click)="addTech()">إضافة</button>
          </div>
        }
      </div>
    </div>

    <div class="grid grid-2 mt-3" style="align-items:start">
      <div class="card">
        <div class="card-head"><h3>حسابات الدخول</h3></div>
        <div class="list">
          @for (u of db.state().users; track u.id) {
            <div class="list-item">
              <div class="ic"><app-icon name="shield" /></div>
              <div class="t"><b>{{ u.name }}</b><span dir="ltr">{{ u.username }}</span></div>
              <span class="chip chip-{{ u.role === 'admin' ? 'accepted' : u.role === 'tech' ? 'progress' : 'draft' }}">{{ roleLabel(u.role) }}</span>
              @if (auth.canWrite()) { <button class="btn btn-sm btn-icon" (click)="removeMember(u)" title="شيل العضو"><app-icon name="trash" /></button> }
            </div>
          } @empty { <div class="empty">مفيش أعضاء غيرك</div> }
        </div>
        @if (auth.canWrite()) {
          <div class="card-pad stack" style="border-top:1px solid var(--line)">
            <div class="grid grid-2">
              <div class="field"><label>الاسم</label><input class="input" [(ngModel)]="newMember.name" placeholder="اسم الفني أو المحاسب" /></div>
              <div class="field"><label>الإيميل (بيتسجل بيه الدخول)</label><input class="input" dir="ltr" [(ngModel)]="newMember.email" placeholder="name@example.com" /></div>
            </div>
            <div class="grid grid-2">
              <div class="field"><label>الصلاحية</label>
                <input class="input" [ngModel]="roleLabel(newMember.role)" (ngModelChange)="setMemberRoleText($event)" list="dl-role" placeholder="مدير النظام / فني / عرض فقط" />
                <datalist id="dl-role"><option value="مدير النظام"></option><option value="فني"></option><option value="عرض فقط"></option></datalist>
              </div>
              <div class="field"><label>كلمة مرور مؤقتة (8 حروف أو أكتر)</label>
                <input class="input" dir="ltr" [(ngModel)]="newMember.password" placeholder="مثال: Install@2026" />
              </div>
            </div>
            <button class="btn btn-primary" (click)="addMember()" [disabled]="adding()">إضافة عضو للفريق</button>
            <div class="hint">الحساب بيتعمل فورًا من غير أي خدمة مدفوعة. سلّم العضو إيميله وكلمة المرور المؤقتة، ويغيّرها من «كلمة مروري» تحت.</div>
          </div>
        }
      </div>

      <div class="card card-pad stack">
        <h3>كلمة مروري</h3>
        <div class="field"><label>كلمة المرور الحالية</label><input class="input" type="password" dir="ltr" [(ngModel)]="pw.current" /></div>
        <div class="grid grid-2">
          <div class="field"><label>الجديدة (8 حروف أو أكتر)</label><input class="input" type="password" dir="ltr" [(ngModel)]="pw.next" /></div>
          <div class="field"><label>تأكيد الجديدة</label><input class="input" type="password" dir="ltr" [(ngModel)]="pw.confirm" /></div>
        </div>
        <button class="btn btn-primary" (click)="changePassword()">غيّر كلمة المرور</button>
        <div class="hint">لو نسيت كلمة المرور، المدير بيبعت لك لينك استعادة من قائمة الأعضاء.</div>
        @if (pwMsg()) { <div class="alert alert-info">{{ pwMsg() }}</div> }
      </div>

      @if (auth.canWrite()) {
        <div class="card card-pad stack">
          <h3>سجل الأخطاء</h3>
          <p class="small muted">أي خطأ بيحصل في متصفح أي مستخدم بيتسجل هنا تلقائيًا (آخر 50). مفيد لما حد يقول «النظام مش شغال».</p>
          <div class="row wrap"><button class="btn" (click)="loadErrors()">تحديث السجل</button></div>
          <div class="list">
            @for (e of db.errors(); track e.id) {
              <div class="list-item">
                <div class="ic" style="background:var(--danger-soft);color:var(--danger)"><app-icon name="bolt" /></div>
                <div class="t"><b class="small">{{ e.message }}</b><span class="small">{{ fmtDateTime(e.at) }} • {{ e.who || 'غير معروف' }} • {{ e.url }}</span></div>
              </div>
            } @empty { <div class="empty">مفيش أخطاء مسجلة</div> }
          </div>
        </div>
      }

      <div class="card card-pad stack">
        <h3>نسخ احتياطية داخل النظام</h3>
        <p class="small muted">نسخة كل يوم أول ما المدير يفتح النظام. آخر 14 نسخة محفوظة جوه النظام، والاسترجاع بضغطة.</p>
        @if (auth.canWrite()) { <div class="row wrap"><button class="btn" (click)="backupNow()">خد نسخة دلوقتي</button></div> }
        @if (db.backupMsg()) { <div class="alert alert-info">{{ db.backupMsg() }}</div> }
        <div class="list">
          @for (b of db.backups(); track b.id) {
            <div class="list-item">
              <div class="ic"><app-icon name="download" /></div>
              <div class="t"><b>{{ fmtDateTime(b.at) }}</b><span>{{ b.total }} مستند • {{ (b.bytes / 1024).toFixed(0) }}KB</span></div>
              @if (auth.canWrite()) { <button class="btn btn-sm" (click)="restoreBackup(b)">استرجاع</button> }
            </div>
          } @empty { <div class="empty">مفيش نسخ لسه</div> }
        </div>
      </div>

      <div class="card card-pad stack">
        <h3>استيراد عملاء من إكسل</h3>
        <p class="small muted">من إكسل: Save As ثم CSV، وبعدها ارفع الملف هنا. الأعمدة: الاسم، التليفون، العنوان، المصدر، ملاحظات — بأي ترتيب، عربي أو إنجليزي.</p>
        <input class="input" type="file" accept=".csv,text/csv,text/plain" (change)="onCsv($event)" [disabled]="!auth.canWrite()" />
        @if (importMsg()) { <div class="alert alert-info">{{ importMsg() }}</div> }
      </div>

      @if (auth.canWrite()) {
      <div class="card card-pad stack" style="border:1px solid #f6d4d4">
          <h3 style="color:#991b1b">تصفير الموقع</h3>
          <p class="small muted">بيتمسح: العملاء، عروض الأسعار، المشاريع، جدول التركيب، الفواتير، المدفوعات، وتذاكر الصيانة. وأرقام العروض والفواتير بترجع تبدأ من 001.</p>
          <p class="small muted">بيفضل زي ما هو: بيانات الشركة (الاسم، التليفون، العنوان، السجل التجاري، الرقم الضريبي، اللوجو، نسبة الضريبة)، الفنيين، وأعضاء الفريق وصلاحياتهم.</p>
          <div class="row wrap" style="gap:10px">
            <button class="btn" (click)="backupForWipe()" [disabled]="wiping()"><app-icon name="download" /> 1) نزّل النسخة الاحتياطية</button>
            @if (wipeReady()) { <span class="chip chip-accepted">النسخة نزلت</span> }
          </div>
          <div class="field">
            <label>2) اكتب كلمة «تصفير» عشان تتأكد</label>
            <input class="input" [(ngModel)]="wipeWord" placeholder="تصفير" [disabled]="!wipeReady() || wiping()" />
          </div>
          <button class="btn btn-danger" (click)="doWipe()" [disabled]="!wipeReady() || wipeWord.trim() !== 'تصفير' || wiping()">3) امسح كل بيانات التشغيل</button>
          <div class="hint">مش هينفع ترجع بعد المسح غير من ملف النسخة الاحتياطية.</div>
          @if (wipeMsg()) { <div class="alert alert-info">{{ wipeMsg() }}</div> }
          @if (db.wipeLog().length) {
            <div>
              <div class="small muted" style="margin-bottom:6px">آخر عمليات التصفير:</div>
              @for (w of db.wipeLog().slice().reverse(); track w.at) {
                <div class="small">{{ fmtDateTime(w.at) }} — {{ w.by }} — {{ w.total }} مستند ({{ summary(w.counts) }})</div>
              }
            </div>
          }
        </div>
      }

      @if (!db.demo) {
        <div class="card card-pad stack">
          <h3>التجربة</h3>
          @if (trial.isTrial()) {
            <p class="small muted">
              حسابك حساب تجربة — فاضل <b>{{ trial.daysLeft() }} يوم</b> من {{ days }}.
              بعد آخر يوم الشاشات بتتقفل، وبياناتك بتفضل محفوظة لحد ما تقرر.
            </p>
            @if (trial.expired()) { <div class="alert alert-warn">التجربة خلصت — الشاشات مقفولة.</div> }
          } @else {
            <p class="small muted">الحساب ده مش حساب تجربة (مفيش قفل عليه). لو ده حساب عميل جديد، ابدأ التجربة من هنا — {{ days }} يوم من النهاردة.</p>
          }
          @if (auth.canWrite()) {
            <div class="row wrap">
              @if (!trial.isTrial()) { <button class="btn btn-primary" (click)="startTrial()">ابدأ تجربة {{ days }} يوم</button> }
              @if (trial.isTrial()) { <button class="btn" (click)="endTrial()">إنهاء التجربة (حساب مدفوع)</button> }
            </div>
          }
          @if (trialMsg()) { <div class="alert alert-info">{{ trialMsg() }}</div> }
        </div>
      }

      <div class="card card-pad stack">
        <h3>البيانات والنسخة الاحتياطية</h3>
        <p class="small muted">النظام بيحفظ البيانات على المتصفح. تقدر ترجّع بيانات العرض الأصلية في أي وقت.</p>
        <div class="row wrap">
          @if (auth.canWrite()) {
            <button class="btn" (click)="backup()"><app-icon name="download" /> نزّل نسخة احتياطية</button>
            <button class="btn" (click)="reset()">استعادة بيانات العرض</button>
          } @else {
            <div class="alert alert-info">إنت داخل بحساب عرض — التعديل متاح للمدير فقط.</div>
          }
        </div>
        @if (msg()) { <div class="alert alert-info">{{ msg() }}</div> }
      </div>
    </div>
  `,
})
export class SettingsPage {
  readonly db = inject(Db);
  readonly auth = inject(Auth);
  readonly trial = inject(Trial);
  readonly days = TRIAL_DAYS;
  readonly trialMsg = signal('');
  company: Company = { ...this.db.state().company };
  techName = ''; techPhone = '';
  newMember: { name?: string; email?: string; password?: string; role: Role } = { role: 'viewer' };
  readonly adding = signal(false);
  readonly pwMsg = signal('');
  pw = { current: '', next: '', confirm: '' };
  readonly msg = signal('');
  readonly wiping = signal(false);
  readonly wipeReady = signal(false);
  readonly wipeMsg = signal('');
  readonly importMsg = signal('');
  wipeWord = '';

  async startTrial() {
    try {
      await this.trial.start();
      this.trialMsg.set('التجربة بدأت — ' + this.days + ' يوم من النهاردة');
    } catch {
      this.trialMsg.set('مش قادر أبدأ التجربة — اتأكد من الصلاحية والاتصال');
    }
  }

  async endTrial() {
    try {
      await this.trial.end();
      this.trialMsg.set('التجربة اتلغت — الحساب بقى مدفوع');
    } catch {
      this.trialMsg.set('مش قادر أنهي التجربة — اتأكد من الصلاحية والاتصال');
    }
  }

  saveCompany() {
    this.company.taxRate = Math.max(0, Math.min(100, Number(this.company.taxRate) || 0));
    this.db.saveCompany(this.company);
    this.msg.set('اتحفظت بيانات الشركة');
  }

  /** The logo is stored in the company document, so it is shrunk before it goes up. */
  async onLogo(ev: Event) {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { this.msg.set('الملف لازم يكون صورة'); return; }
    if (file.size > 4 * 1024 * 1024) { this.msg.set('الصورة كبيرة — اختار صورة أصغر من 4 ميجا'); return; }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result));
      fr.onerror = () => reject(new Error('read failed'));
      fr.readAsDataURL(file);
    }).catch(() => '');
    if (!dataUrl) { this.msg.set('مش قادر أقرأ الصورة'); return; }
    this.company.logo = await this.shrink(dataUrl, 320);
    this.msg.set('اللوجو اتجهز — اضغط حفظ');
  }

  private shrink(dataUrl: string, max: number): Promise<string> {
    return new Promise(resolve => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, max / (img.width || max));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) { resolve(dataUrl); return; }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  }

  removeLogo() { this.company.logo = ''; this.msg.set('اللوجو اتشال — اضغط حفظ'); }
  addTech() {
    if (!this.techName.trim()) return;
    this.db.saveTechnician({ name: this.techName, phone: this.techPhone });
    this.techName = ''; this.techPhone = '';
  }
  setMemberRoleText(text: string) {
    const t = (text || '').trim();
    const roles: Role[] = ['admin', 'tech', 'viewer'];
    const hit = roles.find(r => this.roleLabel(r) === t) || roles.find(r => t && this.roleLabel(r).includes(t));
    this.newMember.role = hit || 'viewer';
  }

  roleLabel(role: Role) {
    return role === 'admin' ? 'مدير النظام' : role === 'tech' ? 'فني' : 'عرض فقط';
  }

  /** Creates a real login, then gives it its role in the members map the rules read. */
  async addMember() {
    const m = this.newMember;
    if (!m.name?.trim()) { this.msg.set('اكتب اسم العضو'); return; }
    if (!m.email?.trim() || !m.email.includes('@')) { this.msg.set('اكتب إيميل صحيح'); return; }
    if ((m.password || '').length < 8) { this.msg.set('كلمة المرور المؤقتة لازم 8 حروف على الأقل'); return; }
    this.adding.set(true);
    this.msg.set('');
    try {
      const res = await this.auth.createMember(m.email, m.password!, m.name!, m.role);
      if ('error' in res) { this.msg.set(res.error); return; }
      await this.db.setMember(res.uid, m.role);
      this.db.saveUser({ id: res.uid, username: m.email.trim().toLowerCase(), name: m.name.trim(), role: m.role, password: '' });
      this.msg.set('اتعمل الحساب: ' + m.email + ' — سلّمه كلمة المرور المؤقتة.');
      this.newMember = { role: 'viewer' };
    } finally {
      this.adding.set(false);
    }
  }

  async removeMember(u: AppUser) {
    if (!confirm('تشيل ' + (u.name || u.username) + ' من الفريق؟ مش هيقدر يدخل بعدها.')) return;
    await this.db.setMember(u.id, null);
    this.db.deleteUser(u.id);
    this.msg.set('اتشال ' + (u.name || u.username) + ' من الفريق');
  }

  async changePassword() {
    this.pwMsg.set('');
    if (this.pw.next !== this.pw.confirm) { this.pwMsg.set('كلمتين المرور مش زي بعض'); return; }
    const err = await this.auth.changeMyPassword(this.pw.current, this.pw.next);
    if (err) { this.pwMsg.set(err); return; }
    this.pw = { current: '', next: '', confirm: '' };
    this.pwMsg.set('اتغيرت كلمة المرور.');
  }

  async sendReset(u: AppUser) {
    const err = await this.auth.sendReset(u.username);
    this.msg.set(err || 'اتبعت لينك استعادة على ' + u.username);
  }
  reset() { this.db.resetDemo(); this.company = { ...this.db.state().company }; this.msg.set('رجعت بيانات العرض'); }

  /** Step 1 of a wipe: the file has to exist on the person's machine before anything goes. */
  backupForWipe() {
    this.backup();
    this.wipeReady.set(true);
    this.wipeMsg.set('النسخة نزلت على جهازك. اكتب «تصفير» تحت لو لسه عايز تكمل.');
  }

  loadErrors() { void this.db.loadErrors(); }

  async backupNow() {
    const meta = await this.db.makeBackup('يدوي');
    if (meta) this.db.backupMsg.set('اتعملت نسخة (' + meta.total + ' مستند)');
  }

  async restoreBackup(b: { id: string; at: string; total: number }) {
    if (!confirm('ترجّع البيانات من نسخة ' + this.fmtDateTime(b.at) + ' (' + b.total + ' مستند)؟ البيانات الحالية هتتكتب فوقيها.')) return;
    const err = await this.db.restoreBackup(b.id);
    this.db.backupMsg.set(err || 'تم الاسترجاع من ' + this.fmtDateTime(b.at));
  }

  /** Excel writes CSV; this reads the header names so the columns can come in any order. */
  async onCsv(ev: Event) {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const text = (await file.text()).replace(/^\uFEFF/, '');
    const lines = text.split(/\r?\n/).filter(l => l.trim().length);
    if (lines.length < 2) { this.importMsg.set('الملف فاضي أو فيه سطر واحد بس'); return; }
    const delim = [',', ';', '\t'].sort((a, b) => lines[0].split(b).length - lines[0].split(a).length)[0];
    const cells = (line: string) => line.split(delim).map(c => c.trim().replace(/^"|"$/g, ''));
    const header = cells(lines[0]).map(h => h.toLowerCase());
    const find = (names: string[]) => header.findIndex(h => names.some(n => h.includes(n)));
    const iName = find(['name', 'اسم', 'الاسم', 'عميل', 'client']);
    const iPhone = find(['phone', 'tel', 'موبايل', 'تليفون', 'هاتف', 'رقم']);
    const iAddr = find(['address', 'عنوان', 'العنوان']);
    const iSrc = find(['source', 'مصدر', 'المصدر']);
    const iNotes = find(['note', 'ملاحظ', 'notes']);
    if (iName < 0) { this.importMsg.set('مش لاقي عمود الاسم في الملف'); return; }
    const rows = lines.slice(1).map(l => {
      const c = cells(l);
      return {
        name: iName >= 0 ? c[iName] || '' : '',
        phone: iPhone >= 0 ? c[iPhone] || '' : '',
        address: iAddr >= 0 ? c[iAddr] || '' : '',
        source: this.mapSource(iSrc >= 0 ? c[iSrc] || '' : ''),
        notes: iNotes >= 0 ? c[iNotes] || '' : '',
      };
    }).filter(r => r.name);
    if (!rows.length) { this.importMsg.set('مفيش صفوف فيها اسم'); return; }
    const added = await this.db.importClients(rows);
    this.importMsg.set('اتضاف ' + added + ' عميل من الملف.');
    input.value = '';
  }

  private mapSource(raw: string) {
    const v = raw.trim().toLowerCase();
    if (/whats|واتس/.test(v)) return 'whatsapp';
    if (/refer|توصي/.test(v)) return 'referral';
    if (/face|فيس/.test(v)) return 'facebook';
    if (/walk|زيار/.test(v)) return 'walkin';
    return 'other';
  }

  async doWipe() {
    if (this.wipeWord.trim() !== 'تصفير') return;
    this.wiping.set(true);
    this.wipeMsg.set('');
    try {
      const entry = await this.db.wipeSite(this.auth.user()?.name || this.auth.user()?.username || 'مدير');
      this.wipeMsg.set('اتمسح ' + entry.total + ' مستند. الموقع بقى نضيف وبيانات الشركة زي ما هي.');
      this.wipeWord = '';
      this.wipeReady.set(false);
    } catch (e: any) {
      this.wipeMsg.set('المسح وقف: ' + (e?.message || 'حاول تاني'));
    } finally {
      this.wiping.set(false);
    }
  }

  summary(counts: Record<string, number>) {
    const labels: Record<string, string> = {
      clients: 'عميل', quotes: 'عرض', projects: 'مشروع', invoices: 'فاتورة', payments: 'دفعة', tickets: 'تذكرة',
    };
    return Object.entries(counts).filter(([, n]) => n > 0).map(([k, n]) => n + ' ' + (labels[k] || k)).join(' • ') || 'مفيش';
  }

  fmtDateTime(iso: string) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('ar-EG') + ' ' + d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
  }
  backup() {
    const url = URL.createObjectURL(new Blob([this.db.exportJson()], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = 'installers-backup.json'; a.click();
    URL.revokeObjectURL(url);
  }
}
