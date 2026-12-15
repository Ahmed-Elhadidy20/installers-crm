import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Db } from '../core/db';
import { ClientSource } from '../core/models';
import { Auth } from '../core/auth';
import { Icon } from '../ui/icon';
import { Client, SOURCE_LABEL } from '../core/models';
import { money, fmtDate } from '../core/fmt';
import { clientPaid, clientRemaining, clientTotal } from '../core/calc';

@Component({
  selector: 'app-clients',
  imports: [FormsModule, RouterLink, Icon],
  template: `
    <div class="page-head">
      <div>
        <h1>العملاء</h1>
        <div class="sub">{{ db.state().clients.length }} عميل مسجل</div>
      </div>
      <div class="actions">
        @if (auth.canWrite()) {
          <button class="btn btn-primary" (click)="openNew()"><app-icon name="plus" /> عميل جديد</button>
        }
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <div class="row" style="flex:1">
          <div style="position:relative;flex:1;max-width:340px">
            <input class="input" [(ngModel)]="term" placeholder="ابحث بالاسم أو التليفون أو العنوان" />
          </div>
        </div>
      </div>
      <div class="table-wrap">
        <table class="tbl stack">
          <thead>
            <tr><th>العميل</th><th>التليفون</th><th class="hide-xs">المصدر</th><th>إجمالي التعامل</th><th>المتبقي</th><th></th></tr>
          </thead>
          <tbody>
            @for (c of rows(); track c.id) {
              <tr>
                <td>
                  <a [routerLink]="['/clients', c.id]" style="font-weight:600">{{ c.name }}</a>
                  <div class="small muted">{{ c.address }}</div>
                </td>
                <td class="num" dir="ltr" style="text-align:right" data-label="التليفون">{{ c.phone }}</td>
                <td class="hide-xs" data-label="المصدر"><span class="pill-soft">{{ sourceLabel(c.source) }}</span></td>
                <td class="num" data-label="إجمالي التعامل">{{ money(total(c.id)) }}</td>
                <td class="num" [style.color]="remaining(c.id) > 0 ? 'var(--danger)' : 'var(--success)'" data-label="المتبقي">{{ money(remaining(c.id)) }}</td>
                <td>
                  @if (auth.canWrite()) {
                    <button class="btn btn-sm btn-icon" (click)="edit(c)" title="تعديل"><app-icon name="edit" /></button>
                  }
                </td>
              </tr>
            } @empty {
              <tr><td colspan="6"><div class="empty">مفيش عملاء مطابقين للبحث</div></td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>

    @if (showForm()) {
      <div class="overlay" (click)="close()">
        <div class="modal" (click)="$event.stopPropagation()">
          <div class="modal-head"><h3>{{ form.id ? 'تعديل عميل' : 'عميل جديد' }}</h3><button class="x" (click)="close()"><app-icon name="x" /></button></div>
          <div class="modal-body">
            <div class="field"><label>اسم العميل</label><input class="input" [(ngModel)]="form.name" placeholder="مثال: شركة النور للتجارة" /></div>
            <div class="grid grid-2">
              <div class="field"><label>التليفون</label><input class="input" [(ngModel)]="form.phone" dir="ltr" placeholder="01000000000" /></div>
              <div class="field"><label>مصدر العميل</label>
                <input class="input" [ngModel]="sourceLabel(form.source)" (ngModelChange)="setSourceText($event)" list="dl-source" placeholder="واتساب / توصية / فيسبوك / زيارة" />
                <datalist id="dl-source">
                  @for (s of sources; track s) { <option [value]="sourceLabel(s)"></option> }
                </datalist>
              </div>
            </div>
            <div class="field"><label>العنوان</label><input class="input" [(ngModel)]="form.address" placeholder="المدينة، الشارع، علامة مميزة" /></div>
            <div class="field"><label>ملاحظات</label><textarea class="textarea" [(ngModel)]="form.notes" placeholder="تفاصيل بتفيد في الزيارة أو المتابعة"></textarea></div>
          </div>
          <div class="modal-foot">
            <button class="btn btn-primary" (click)="save()">حفظ</button>
            <button class="btn" (click)="close()">إلغاء</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ClientsPage {
  readonly sources: ClientSource[] = ['whatsapp', 'referral', 'facebook', 'walkin', 'other'];
  /** The source is typed, not picked from a list; anything unrecognised is "أخرى". */
  setSourceText(text: string) {
    const t = (text || '').trim();
    const hit = this.sources.find(s => this.sourceLabel(s) === t)
      || this.sources.find(s => t && (this.sourceLabel(s).includes(t) || s.includes(t.toLowerCase())));
    this.form.source = (hit || 'other') as ClientSource;
  }
  readonly db = inject(Db);
  readonly auth = inject(Auth);
  readonly money = money;
  readonly sourceLabel = (s: any) => SOURCE_LABEL[s] || s;
  readonly total = (id: string) => clientTotal(this.db.state(), id);
  readonly paid = (id: string) => clientPaid(this.db.state(), id);
  readonly remaining = (id: string) => clientRemaining(this.db.state(), id);

  term = '';
  readonly showForm = signal(false);
  form: Partial<Client> = {};

  readonly rows = computed(() => {
    const t = this.term.trim();
    const list = [...this.db.state().clients].sort((a, b) => a.name.localeCompare(b.name, 'ar'));
    if (!t) return list;
    return list.filter(c => (c.name + ' ' + c.phone + ' ' + c.address).includes(t));
  });

  openNew() { this.form = { source: 'whatsapp' }; this.showForm.set(true); }
  edit(c: Client) { this.form = { ...c }; this.showForm.set(true); }
  close() { this.showForm.set(false); }
  save() {
    if (!this.form.name?.trim()) return;
    this.db.saveClient(this.form);
    this.close();
  }
}
