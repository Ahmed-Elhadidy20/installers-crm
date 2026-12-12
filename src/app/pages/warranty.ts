import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Db } from '../core/db';
import { Auth } from '../core/auth';
import { Icon } from '../ui/icon';
import { fmtDate, money, today } from '../core/fmt';
import { clientName, techName, warrantyDays, warrantyEnd } from '../core/calc';

@Component({
  selector: 'app-warranty',
  imports: [FormsModule, RouterLink, Icon],
  template: `
    <div class="page-head"><div><h1>الضمان والصيانة</h1><div class="sub">متابعة ضمانات التركيبات وزيارات الصيانة</div></div></div>

    <div class="grid grid-3">
      <div class="kpi green"><div class="label">ضمان ساري</div><div class="value">{{ active().length }}</div></div>
      <div class="kpi accent"><div class="label">قرب ينتهي (60 يوم)</div><div class="value">{{ soon().length }}</div></div>
      <div class="kpi red"><div class="label">زيارات صيانة مفتوحة</div><div class="value">{{ openTickets().length }}</div></div>
    </div>

    <div class="card mt-3">
      <div class="card-head"><h3>الضمانات</h3></div>
      <div class="table-wrap">
        <table class="tbl">
          <thead><tr><th>المشروع</th><th>العميل</th><th class="hide-xs">تاريخ التركيب</th><th>المدة</th><th>ينتهي</th><th>الحالة</th></tr></thead>
          <tbody>
            @for (p of withWarranty(); track p.id) {
              <tr>
                <td><a [routerLink]="['/projects', p.id]" style="font-weight:600">{{ p.title }}</a></td>
                <td>{{ name(p.clientId) }}</td>
                <td class="hide-xs small">{{ fmtDate(p.installDate) }}</td>
                <td class="small">{{ p.warrantyMonths }} شهر</td>
                <td class="small">{{ fmtDate(end(p)) }}</td>
                <td><span class="chip chip-{{ days(p) > 60 ? 'accepted' : days(p) > 0 ? 'scheduled' : 'rejected' }}">
                  {{ days(p) > 0 ? 'ساري — فاضل ' + days(p) + ' يوم' : 'منتهي' }}</span></td>
              </tr>
            } @empty { <tr><td colspan="6"><div class="empty">مفيش ضمانات مسجلة</div></td></tr> }
          </tbody>
        </table>
      </div>
    </div>

    <div class="card mt-3">
      <div class="card-head"><h3>زيارات الصيانة</h3></div>
      <div class="list">
        @for (t of tickets(); track t.id) {
          <div class="list-item">
            <div class="ic" [style.background]="t.status === 'open' ? 'var(--danger-soft)' : '#f1f5f9'" [style.color]="t.status === 'open' ? 'var(--danger)' : '#475569'"><app-icon name="wrench" /></div>
            <div class="t"><b>{{ t.issue }}</b><span>{{ name(t.clientId) }} • {{ fmtDate(t.date) }} • {{ tech(t.technicianId) }}</span></div>
            <div class="end row" style="gap:8px">
              <span class="small" style="font-weight:700">{{ money(t.cost) }}</span>
              @if (auth.canWrite() && t.status === 'open') {
                <button class="btn btn-sm" (click)="close(t)">تم</button>
              } @else {
                <span class="chip chip-{{ t.status }}">{{ t.status === 'open' ? 'مفتوح' : 'تم' }}</span>
              }
            </div>
          </div>
        } @empty { <div class="empty">مفيش زيارات صيانة</div> }
      </div>
    </div>
  `,
})
export class WarrantyPage {
  readonly db = inject(Db);
  readonly auth = inject(Auth);
  readonly fmtDate = fmtDate; readonly money = money;
  readonly name = (id: string) => clientName(this.db.state(), id);
  readonly tech = (id: string) => techName(this.db.state(), id);
  readonly end = (p: any) => warrantyEnd(p);
  readonly days = (p: any) => warrantyDays(p);
  readonly withWarranty = computed(() => this.db.state().projects.filter(p => p.warrantyMonths > 0 && p.installDate)
    .sort((a, b) => warrantyEnd(a).localeCompare(warrantyEnd(b))));
  readonly active = computed(() => this.withWarranty().filter(p => warrantyDays(p) > 0));
  readonly soon = computed(() => this.withWarranty().filter(p => warrantyDays(p) > 0 && warrantyDays(p) <= 60));
  readonly tickets = computed(() => [...this.db.state().tickets].sort((a, b) => b.date.localeCompare(a.date)));
  readonly openTickets = computed(() => this.tickets().filter(t => t.status === 'open'));
  close(t: any) { this.db.saveTicket({ ...t, status: 'done' }); }
}
