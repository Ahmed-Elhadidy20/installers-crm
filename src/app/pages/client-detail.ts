import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Db } from '../core/db';
import { Icon } from '../ui/icon';
import { money, fmtDate } from '../core/fmt';
import { PROJECT_LABEL, QUOTE_LABEL, SOURCE_LABEL } from '../core/models';
import { clientPaid, clientRemaining, clientTotal, projectRemaining, quoteTotal } from '../core/calc';

@Component({
  selector: 'app-client-detail',
  imports: [RouterLink, Icon],
  template: `
    @if (client(); as c) {
      <div class="page-head">
        <div>
          <a class="small muted" routerLink="/clients">← العملاء</a>
          <h1>{{ c.name }}</h1>
          <div class="sub">{{ c.address }}</div>
        </div>
        <div class="actions">
          <a class="btn" [href]="'tel:' + c.phone"><app-icon name="phone" /> {{ c.phone }}</a>
          <a class="btn btn-primary" routerLink="/quotes/new"><app-icon name="plus" /> عرض سعر</a>
        </div>
      </div>

      <div class="grid grid-3">
        <div class="kpi"><div class="label">إجمالي التعامل</div><div class="value">{{ money(total()) }}</div></div>
        <div class="kpi green"><div class="label">المدفوع</div><div class="value">{{ money(paid()) }}</div></div>
        <div class="kpi red"><div class="label">المتبقي</div><div class="value">{{ money(remaining()) }}</div></div>
      </div>

      <div class="grid grid-2 mt-3">
        <div class="card">
          <div class="card-head"><h3>بيانات العميل</h3></div>
          <div class="card-pad stack">
            <div class="row"><span class="muted small" style="width:90px">المصدر</span><span class="pill-soft">{{ sourceLabel(c.source) }}</span></div>
            <div class="row"><span class="muted small" style="width:90px">تاريخ الإضافة</span><span>{{ fmtDate(c.createdAt) }}</span></div>
            <div class="divider"></div>
            <div><div class="muted small">ملاحظات</div><p style="margin-top:4px">{{ c.notes || '—' }}</p></div>
          </div>
        </div>

        <div class="card">
          <div class="card-head"><h3>عروض الأسعار</h3></div>
          <div class="list">
            @for (q of quotes(); track q.id) {
              <a class="list-item" [routerLink]="['/quotes', q.id]">
                <div class="ic"><app-icon name="file" /></div>
                <div class="t"><b>{{ q.number }}</b><span>{{ fmtDate(q.date) }}</span></div>
                <div class="end"><div class="small" style="font-weight:700">{{ money(qt(q)) }}</div>
                  <span class="chip chip-{{ q.status }}">{{ qlabel(q.status) }}</span></div>
              </a>
            } @empty { <div class="empty">مفيش عروض للعميل ده</div> }
          </div>
        </div>
      </div>

      <div class="card mt-3">
        <div class="card-head"><h3>المشاريع</h3></div>
        <div class="list">
          @for (p of projects(); track p.id) {
            <a class="list-item" [routerLink]="['/projects', p.id]">
              <div class="ic"><app-icon name="wrench" /></div>
              <div class="t"><b>{{ p.title }}</b><span>{{ p.number }} • تركيب {{ fmtDate(p.installDate) }}</span></div>
              <div class="end"><div class="small" style="font-weight:700">{{ money(p.value) }}</div>
                <div class="small muted">متبقي {{ money(remainingOf(p)) }}</div></div>
            </a>
          } @empty { <div class="empty">مفيش مشاريع للعميل ده</div> }
        </div>
      </div>
    } @else {
      <div class="empty">العميل غير موجود</div>
    }
  `,
})
export class ClientDetailPage {
  private db = inject(Db);
  private route = inject(ActivatedRoute);
  readonly money = money; readonly fmtDate = fmtDate;
  readonly sourceLabel = (s: any) => SOURCE_LABEL[s] || s;
  readonly qlabel = (s: any) => QUOTE_LABEL[s] || s;
  readonly plabel = (s: any) => (PROJECT_LABEL as any)[s] || s;
  readonly qt = (q: any) => quoteTotal(q);
  private id = this.route.snapshot.paramMap.get('id') || '';
  readonly client = computed(() => this.db.state().clients.find(c => c.id === this.id));
  readonly total = computed(() => clientTotal(this.db.state(), this.id));
  readonly paid = computed(() => clientPaid(this.db.state(), this.id));
  readonly remaining = computed(() => clientRemaining(this.db.state(), this.id));
  readonly quotes = computed(() => this.db.state().quotes.filter(q => q.clientId === this.id).sort((a, b) => b.date.localeCompare(a.date)));
  readonly projects = computed(() => this.db.state().projects.filter(p => p.clientId === this.id));
  remainingOf(p: any) { return projectRemaining(this.db.state(), p); }
}
