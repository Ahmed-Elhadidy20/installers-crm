import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Db } from '../core/db';
import { Icon } from '../ui/icon';
import { fmtDate, money, str } from '../core/fmt';
import { clientName, invoicePaid } from '../core/calc';
import { METHOD_LABEL } from '../core/models';

@Component({
  selector: 'app-invoices',
  imports: [RouterLink, Icon],
  template: `
    <div class="page-head"><div><h1>الفواتير والمدفوعات</h1><div class="sub">{{ rows().length }} فاتورة</div></div></div>

    <div class="grid grid-3">
      <div class="kpi"><div class="label">إجمالي الفواتير</div><div class="value">{{ money(totalInvoiced()) }}</div></div>
      <div class="kpi green"><div class="label">المتحصل</div><div class="value">{{ money(totalPaid()) }}</div></div>
      <div class="kpi red"><div class="label">المتبقي</div><div class="value">{{ money(totalInvoiced() - totalPaid()) }}</div></div>
    </div>

    <div class="card mt-3">
      <div class="table-wrap">
        <table class="tbl">
          <thead><tr><th>الفاتورة</th><th>العميل</th><th class="hide-xs">المشروع</th><th class="hide-xs">التاريخ</th><th>المبلغ</th><th>المدفوع</th><th>الحالة</th><th></th></tr></thead>
          <tbody>
            @for (i of rows(); track i.id) {
              <tr>
                <td style="font-weight:600">{{ i.number }}</td>
                <td>{{ name(i.clientId) }}</td>
                <td class="hide-xs small"><a [routerLink]="['/projects', i.projectId]">{{ projectTitle(i.projectId) }}</a></td>
                <td class="hide-xs small muted">{{ fmtDate(i.date) }}</td>
                <td class="num">{{ money(i.amount) }}</td>
                <td class="num">{{ money(paid(i.id)) }}</td>
                <td><span class="chip chip-{{ paid(i.id) >= i.amount ? 'accepted' : 'scheduled' }}">{{ paid(i.id) >= i.amount ? 'مدفوعة' : 'جزئي' }}</span></td>
                <td><a class="btn btn-sm" [routerLink]="['/invoices', i.id, 'print']" title="طباعة الفاتورة"><app-icon name="printer" /></a></td>
              </tr>
            } @empty { <tr><td colspan="7"><div class="empty">مفيش فواتير</div></td></tr> }
          </tbody>
        </table>
      </div>
    </div>

    <div class="card mt-3">
      <div class="card-head"><h3>آخر المدفوعات</h3></div>
      <div class="list">
        @for (p of payments(); track p.id) {
          <div class="list-item">
            <div class="ic" style="background:var(--success-soft);color:var(--success)"><app-icon name="money" /></div>
            <div class="t"><b>{{ name(projectClient(p.projectId)) }}</b><span>{{ fmtDate(p.date) }} • {{ method(p.method) }} • {{ p.note || 'دفعة' }}</span></div>
            <div class="end small" style="font-weight:700;color:var(--success)">{{ money(p.amount) }}</div>
            <a class="btn btn-sm" [routerLink]="['/payments', p.id, 'print']" title="طباعة إيصال الدفعة"><app-icon name="printer" /></a>
          </div>
        }
      </div>
    </div>
  `,
})
export class InvoicesPage {
  readonly db = inject(Db);
  readonly fmtDate = fmtDate; readonly money = money;
  readonly name = (id: string) => clientName(this.db.state(), id);
  readonly method = (m: any) => (METHOD_LABEL as any)[m] || m;
  readonly paid = (id: string) => invoicePaid(this.db.state(), id);
  readonly rows = computed(() => [...this.db.state().invoices].sort((a, b) => str(b.date).localeCompare(str(a.date))));
  readonly payments = computed(() => [...this.db.state().payments].sort((a, b) => str(b.date).localeCompare(str(a.date))).slice(0, 12));
  readonly totalInvoiced = computed(() => this.db.state().invoices.reduce((t, i) => t + i.amount, 0));
  readonly totalPaid = computed(() => this.db.state().payments.reduce((t, p) => t + p.amount, 0));
  projectTitle(id: string) { return this.db.state().projects.find(p => p.id === id)?.title || '—'; }
  projectClient(id: string) { return this.db.state().projects.find(p => p.id === id)?.clientId || ''; }
}
