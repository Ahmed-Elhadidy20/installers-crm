import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Db } from '../core/db';
import { Auth } from '../core/auth';
import { Icon } from '../ui/icon';
import { money, fmtDate } from '../core/fmt';
import { QUOTE_LABEL, QuoteStatus } from '../core/models';
import { clientName, quoteTotal } from '../core/calc';

@Component({
  selector: 'app-quotes',
  imports: [RouterLink, Icon],
  template: `
    <div class="page-head">
      <div><h1>عروض الأسعار</h1><div class="sub">{{ rows().length }} عرض — من الفكرة للعقد</div></div>
      <div class="actions">
        @if (auth.canWrite()) { <a class="btn btn-primary" routerLink="/quotes/new"><app-icon name="plus" /> عرض جديد</a> }
      </div>
    </div>

    <div class="tabs">
      @for (f of filters; track f.key) {
        <button [class.on]="status() === f.key" (click)="status.set(f.key)">{{ f.label }} ({{ count(f.key) }})</button>
      }
    </div>

    <div class="card">
      <div class="table-wrap">
        <table class="tbl">
          <thead><tr><th>العرض</th><th>العميل</th><th class="hide-xs">التاريخ</th><th>الإجمالي</th><th>الحالة</th><th></th></tr></thead>
          <tbody>
            @for (q of rows(); track q.id) {
              <tr>
                <td><a [routerLink]="['/quotes', q.id]" style="font-weight:600">{{ q.number }}</a></td>
                <td>{{ name(q.clientId) }}</td>
                <td class="hide-xs small muted">{{ fmtDate(q.date) }}</td>
                <td class="num" style="font-weight:600">{{ money(total(q)) }}</td>
                <td><span class="chip chip-{{ q.status }}">{{ label(q.status) }}</span></td>
                <td class="row" style="justify-content:flex-start">
                  <a class="btn btn-sm" [routerLink]="['/quotes', q.id, 'print']" title="طباعة"><app-icon name="printer" /></a>
                  @if (auth.canWrite() && q.status === 'sent') {
                    <button class="btn btn-sm" (click)="accept(q)" title="تحويل لمشروع"><app-icon name="check" /></button>
                  }
                </td>
              </tr>
            } @empty { <tr><td colspan="6"><div class="empty">مفيش عروض في القسم ده</div></td></tr> }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class QuotesPage {
  readonly db = inject(Db);
  readonly auth = inject(Auth);
  readonly money = money; readonly fmtDate = fmtDate;
  readonly label = (s: QuoteStatus) => QUOTE_LABEL[s];
  readonly name = (id: string) => clientName(this.db.state(), id);
  readonly total = (q: any) => quoteTotal(q);
  readonly status = signal<'all' | QuoteStatus>('all');
  readonly filters = [
    { key: 'all' as const, label: 'الكل' }, { key: 'draft' as const, label: 'مسودة' },
    { key: 'sent' as const, label: 'مُرسل' }, { key: 'accepted' as const, label: 'مقبول' },
    { key: 'rejected' as const, label: 'مرفوض' },
  ];
  count(k: 'all' | QuoteStatus) {
    return k === 'all' ? this.db.state().quotes.length : this.db.state().quotes.filter(q => q.status === k).length;
  }
  readonly rows = computed(() => {
    const s = this.status();
    const list = [...this.db.state().quotes].sort((a, b) => b.date.localeCompare(a.date));
    return s === 'all' ? list : list.filter(q => q.status === s);
  });
  async accept(q: any) { await this.db.convertQuote(q); }
}
