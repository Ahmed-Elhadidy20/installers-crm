import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Db } from '../core/db';
import { Auth } from '../core/auth';
import { Icon } from '../ui/icon';
import { fmtDate, money, today } from '../core/fmt';
import { PROJECT_LABEL, Project, ProjectStatus } from '../core/models';
import { invoicePaid, projectPaid, projectRemaining, warrantyDays, warrantyEnd } from '../core/calc';

@Component({
  selector: 'app-project-detail',
  imports: [FormsModule, RouterLink, Icon],
  template: `
    @if (p(); as project) {
      <div class="page-head">
        <div>
          <a class="small muted" routerLink="/projects">← المشاريع</a>
          <h1>{{ project.title }}</h1>
          <div class="sub">{{ project.number }} • {{ clientName() }}</div>
        </div>
        <div class="actions">
          <span class="chip chip-{{ project.status === 'in_progress' ? 'progress' : project.status }}" style="align-self:center">{{ label(project.status) }}</span>
          @if (auth.canWrite()) {
            @for (s of statuses; track s) {
              <button class="btn btn-sm" [disabled]="project.status === s" (click)="setStatus(s)">{{ label(s) }}</button>
            }
          }
        </div>
      </div>

      <div class="grid grid-4">
        <div class="kpi"><div class="label">قيمة العقد</div><div class="value">{{ money(project.value) }}</div></div>
        <div class="kpi green"><div class="label">المدفوع</div><div class="value">{{ money(paid()) }}</div></div>
        <div class="kpi red"><div class="label">المتبقي</div><div class="value">{{ money(remaining()) }}</div></div>
        <div class="kpi blue"><div class="label">الضمان</div><div class="value">{{ project.warrantyMonths ? project.warrantyMonths + ' شهر' : '—' }}</div>
          <div class="delta">{{ project.warrantyMonths ? ('ينتهي ' + fmtDate(warrantyEnd(project))) : 'بدون ضمان' }}</div></div>
      </div>

      <div class="grid grid-2 mt-3" style="align-items:start">
        <div class="card card-pad stack">
          <h3>التركيب والجدول</h3>
          <div class="grid grid-2">
            <div class="field"><label>تاريخ التركيب</label><input class="input" type="date" [(ngModel)]="edit.installDate" [disabled]="!auth.canWrite()" /></div>
            <div class="field"><label>الفني المسؤول</label>
              <select class="select" [(ngModel)]="edit.technicianId" [disabled]="!auth.canWrite()">
                <option value="">غير محدد</option>
                @for (t of db.state().technicians; track t.id) { <option [value]="t.id">{{ t.name }}</option> }
              </select>
            </div>
          </div>
          <div class="field"><label>ملاحظات الموقع</label><textarea class="textarea" [(ngModel)]="edit.siteNotes" [disabled]="!auth.canWrite()"></textarea></div>
          <div class="grid grid-2">
            <div class="field"><label>مدة الضمان (شهور)</label><input class="input" type="number" min="0" [(ngModel)]="edit.warrantyMonths" [disabled]="!auth.canWrite()" /></div>
            <div class="field"><label>قيمة المشروع</label><input class="input" type="number" [(ngModel)]="edit.value" [disabled]="!auth.canWrite()" /></div>
          </div>
          @if (auth.canWrite()) { <button class="btn btn-primary" (click)="save()">حفظ التعديلات</button> }
        </div>

        <div class="card">
          <div class="card-head"><h3>الفواتير والمدفوعات</h3>
            @if (auth.canWrite()) { <button class="btn btn-sm more" (click)="showInv.set(!showInv())"><app-icon name="plus" /> فاتورة</button> }
          </div>
          @if (showInv() && auth.canWrite()) {
            <div class="card-pad row wrap" style="border-bottom:1px solid var(--line)">
              <div class="field" style="flex:1"><label>المبلغ</label><input class="input" type="number" [(ngModel)]="invAmount" /></div>
              <div class="field" style="flex:1"><label>البيان</label><input class="input" [(ngModel)]="invNote" placeholder="دفعة مقدمة / الباقي" /></div>
              <button class="btn btn-primary" style="align-self:flex-end" (click)="addInvoice()">إضافة</button>
            </div>
          }
          <div class="list">
            @for (inv of invoices(); track inv.id) {
              <div class="list-item">
                <div class="ic"><app-icon name="receipt" /></div>
                <div class="t"><b>{{ inv.number }}</b><span>{{ fmtDate(inv.date) }} • {{ inv.note || 'فاتورة' }}</span></div>
                <div class="end">
                  <div class="small" style="font-weight:700">{{ money(inv.amount) }}</div>
                  <div class="small" [style.color]="invPaid(inv.id) >= inv.amount ? 'var(--success)' : 'var(--danger)'">
                    {{ invPaid(inv.id) >= inv.amount ? 'مدفوعة' : 'متبقي ' + money(inv.amount - invPaid(inv.id)) }}
                  </div>
                </div>
              </div>
            } @empty { <div class="empty">مفيش فواتير</div> }
          </div>
          @if (auth.canWrite() && unpaid().length) {
            <div class="card-pad row wrap" style="border-top:1px solid var(--line)">
              <select class="select" style="flex:1" [(ngModel)]="payInvoice">
                @for (i of unpaid(); track i.id) { <option [value]="i.id">{{ i.number }} — متبقي {{ money(i.amount - invPaid(i.id)) }}</option> }
              </select>
              <input class="input" style="width:130px" type="number" [(ngModel)]="payAmount" placeholder="المبلغ" />
              <select class="select" style="width:130px" [(ngModel)]="payMethod">
                <option value="cash">كاش</option><option value="bank">تحويل بنكي</option><option value="wallet">محفظة</option>
              </select>
              <button class="btn btn-primary" (click)="addPayment()">تسجيل دفعة</button>
            </div>
          }
        </div>
      </div>

      <div class="card mt-3">
        <div class="card-head"><h3>الصيانة والمتابعة</h3></div>
        <div class="list">
          @for (t of tickets(); track t.id) {
            <div class="list-item">
              <div class="ic" [style.background]="t.status === 'open' ? 'var(--danger-soft)' : '#f1f5f9'" [style.color]="t.status === 'open' ? 'var(--danger)' : '#475569'"><app-icon name="wrench" /></div>
              <div class="t"><b>{{ t.issue }}</b><span>{{ fmtDate(t.date) }} • {{ tech(t.technicianId) }}</span></div>
              <div class="end"><span class="chip chip-{{ t.status }}">{{ t.status === 'open' ? 'مفتوح' : 'تم' }}</span></div>
            </div>
          } @empty { <div class="empty">مفيش زيارات صيانة</div> }
        </div>
      </div>
    } @else { <div class="empty">المشروع غير موجود</div> }
  `,
})
export class ProjectDetailPage {
  readonly db = inject(Db);
  readonly auth = inject(Auth);
  private route = inject(ActivatedRoute);
  readonly money = money; readonly fmtDate = fmtDate; readonly warrantyEnd = warrantyEnd;
  readonly label = (s: ProjectStatus) => PROJECT_LABEL[s];
  readonly statuses: ProjectStatus[] = ['scheduled', 'in_progress', 'done'];
  private id = this.route.snapshot.paramMap.get('id') || '';
  readonly p = computed(() => this.db.state().projects.find(x => x.id === this.id));
  edit: Partial<Project> = { ...(this.p() as Project) };
  readonly paid = computed(() => projectPaid(this.db.state(), this.id));
  readonly remaining = computed(() => projectRemaining(this.db.state(), this.p() as Project));
  readonly invoices = computed(() => this.db.state().invoices.filter(i => i.projectId === this.id));
  readonly tickets = computed(() => this.db.state().tickets.filter(t => t.projectId === this.id));
  readonly showInv = signal(false);
  invAmount = 0; invNote = '';
  payInvoice = ''; payAmount = 0; payMethod: 'cash' | 'bank' | 'wallet' = 'cash';
  readonly unpaid = computed(() => this.invoices().filter(i => invoicePaid(this.db.state(), i.id) < i.amount));

  clientName() { const c = this.db.state().clients.find(x => x.id === this.p()?.clientId); return c?.name || '—'; }
  tech(id: string) { return this.db.state().technicians.find(t => t.id === id)?.name || 'غير محدد'; }
  invPaid(id: string) { return invoicePaid(this.db.state(), id); }
  setStatus(s: ProjectStatus) { const p = this.p(); if (p) { this.db.saveProject({ ...p, status: s }); this.edit = { ...p, status: s }; } }
  save() { const p = this.p(); if (p) this.db.saveProject({ ...p, ...this.edit } as Project); }
  addInvoice() {
    if (!this.invAmount) return;
    this.db.addInvoice(this.id, this.invAmount, this.invNote);
    this.invAmount = 0; this.invNote = ''; this.showInv.set(false);
  }
  addPayment() {
    const inv = this.payInvoice || this.unpaid()[0]?.id;
    if (!inv || !this.payAmount) return;
    this.db.addPayment(inv, this.payAmount, this.payMethod);
    this.payAmount = 0;
  }
}
