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
          <div class="field"><label>السجل الضريبي</label><input class="input" [(ngModel)]="company.taxId" [disabled]="!auth.canWrite()" /></div>
        </div>
        <div class="field"><label>العنوان</label><input class="input" [(ngModel)]="company.address" [disabled]="!auth.canWrite()" /></div>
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
            <div class="grid grid-2">
              <div class="field"><label>كلمة المرور</label><input class="input" [(ngModel)]="newUser.password" /></div>
              <div class="field"><label>الصلاحية</label>
                <select class="select" [(ngModel)]="newUser.role"><option value="admin">مدير النظام</option><option value="viewer">عرض فقط</option></select>
              </div>
            </div>
            <button class="btn btn-primary" (click)="addUser()">إضافة مستخدم</button>
          </div>
        }
      </div>

      <div class="card card-pad stack">
        <h3>البيانات التجريبية</h3>
        <p class="small muted">النظام بيحفظ البيانات على المتصفح. تقدر ترجّع بيانات العرض الأصلية في أي وقت.</p>
        <div class="row wrap">
          @if (auth.canWrite()) {
            <button class="btn" (click)="reset()">استعادة بيانات العرض</button>
            <button class="btn btn-danger" (click)="clear()">مسح كل البيانات</button>
            <button class="btn" (click)="backup()"><app-icon name="download" /> نسخة احتياطية</button>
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

  saveCompany() { this.db.saveCompany(this.company); this.msg.set('اتحفظت بيانات الشركة'); }
  addTech() {
    if (!this.techName.trim()) return;
    this.db.saveTechnician({ name: this.techName, phone: this.techPhone });
    this.techName = ''; this.techPhone = '';
  }
  addUser() {
    if (!this.newUser.username || !this.newUser.password) return;
    this.db.saveUser(this.newUser);
    this.newUser = { role: 'viewer' };
    this.msg.set('اتضاف المستخدم');
  }
  reset() { this.db.resetDemo(); this.company = { ...this.db.state().company }; this.msg.set('رجعت بيانات العرض'); }
  clear() { if (confirm('مسح كل العملاء والعروض والمشاريع؟')) { this.db.clearData(); this.msg.set('اتمسحت البيانات'); } }
  backup() {
    const url = URL.createObjectURL(new Blob([this.db.exportJson()], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = 'installers-backup.json'; a.click();
    URL.revokeObjectURL(url);
  }
}
