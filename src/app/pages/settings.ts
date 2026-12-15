import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Db } from '../core/db';
import { Auth } from '../core/auth';
import { Icon } from '../ui/icon';
import { Company, AppUser } from '../core/models';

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
              <div class="t"><b>{{ u.name }}</b><span>{{ u.username }} • {{ u.role === 'admin' ? 'مدير النظام' : 'عرض فقط' }}</span></div>
              @if (auth.canWrite() && u.username !== 'admin') { <button class="btn btn-sm btn-icon end" (click)="db.deleteUser(u.id)"><app-icon name="trash" /></button> }
            </div>
          }
        </div>
        @if (auth.canWrite()) {
          <div class="card-pad stack" style="border-top:1px solid var(--line)">
            <div class="grid grid-2">
              <div class="field"><label>الاسم</label><input class="input" [(ngModel)]="newUser.name" /></div>
              <div class="field"><label>اسم المستخدم</label><input class="input" [(ngModel)]="newUser.username" dir="ltr" /></div>
            </div>
            <div class="field"><label>الصلاحية</label>
              <select class="select" [(ngModel)]="newUser.role"><option value="admin">مدير النظام</option><option value="viewer">عرض فقط</option></select>
            </div>
            <button class="btn btn-primary" (click)="addUser()">إضافة عضو للفريق</button>
            <div class="hint">دخول الأعضاء بيتم بحساب Firebase على نفس اسم المستخدم — بيتعمل من كونسول Firebase (Authentication ← Add user) بنفس الإيميل: اسم المستخدم&#64;ehinstallers.app</div>
          </div>
        }
      </div>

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
  company: Company = { ...this.db.state().company };
  techName = ''; techPhone = '';
  newUser: Partial<AppUser> = { role: 'viewer' };
  readonly msg = signal('');
  readonly wiping = signal(false);
  readonly wipeReady = signal(false);
  readonly wipeMsg = signal('');
  wipeWord = '';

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
  addUser() {
    if (!this.newUser.username) return;
    this.db.saveUser(this.newUser);
    this.newUser = { role: 'viewer' };
    this.msg.set('اتضاف المستخدم');
  }
  reset() { this.db.resetDemo(); this.company = { ...this.db.state().company }; this.msg.set('رجعت بيانات العرض'); }

  /** Step 1 of a wipe: the file has to exist on the person's machine before anything goes. */
  backupForWipe() {
    this.backup();
    this.wipeReady.set(true);
    this.wipeMsg.set('النسخة نزلت على جهازك. اكتب «تصفير» تحت لو لسه عايز تكمل.');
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
