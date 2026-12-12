import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Db } from '../core/db';
import { Icon } from '../ui/icon';
import { money, num, fmtShort, fmtDate, lastMonths, monthLabel, today, daysBetween } from '../core/fmt';
import { PROJECT_LABEL, QUOTE_LABEL } from '../core/models';
import { acceptanceRate, clientName, monthProjects, projectRemaining, revenueByMonth, techName, totalReceivables } from '../core/calc';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, Icon],
  template: `
    <div class="page-head">
      <div>
        <h1>أهلاً {{ authName() }}</h1>
        <div class="sub">{{ todayLabel() }} — نظرة سريعة على الشغل</div>
      </div>
    </div>

    <div class="grid grid-4">
      <div class="kpi accent">
        <div class="label">مشاريع الشهر</div>
        <div class="value">{{ month().count }} <span class="small muted">مشروع</span></div>
        <div class="delta">{{ money(month().value) }} إجمالي قيمة</div>
        <div class="ico"><app-icon name="wrench" /></div>
      </div>
      <div class="kpi green">
        <div class="label">إيراد الشهر (متحصل)</div>
        <div class="value">{{ money(monthRevenue()) }}</div>
        <div class="delta">مدفوعات مسجلة في {{ monthName() }}</div>
        <div class="ico"><app-icon name="money" /></div>
      </div>
      <div class="kpi red">
        <div class="label">متبقي على العملاء</div>
        <div class="value">{{ money(receivables()) }}</div>
        <div class="delta">إجمالي المستحق على كل المشاريع</div>
        <div class="ico"><app-icon name="receipt" /></div>
      </div>
      <div class="kpi blue">
        <div class="label">معدل قبول العروض</div>
        <div class="value">{{ acc().rate }}%</div>
        <div class="delta">{{ acc().accepted }} مقبول من {{ acc().accepted + acc().rejected }} عرض محسوم</div>
        <div class="ico"><app-icon name="trend" /></div>
      </div>
    </div>

    <div class="grid grid-2 mt-3" style="grid-template-columns: 1.55fr 1fr">
      <div class="card">
        <div class="card-head"><h3>الإيراد آخر 6 شهور</h3><a class="more" routerLink="/reports">التقارير</a></div>
        <div class="card-pad">
          <div class="bars">
            @for (b of bars(); track b.key) {
              <div class="bar-col">
                <div class="bar-val">{{ b.value ? (b.value / 1000).toFixed(0) + 'k' : '' }}</div>
                <div class="bar" [class.zero]="!b.value" [style.height.%]="barHeight(b.value)"></div>
                <div class="bar-label">{{ b.label }}</div>
              </div>
            }
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-head"><h3>تركيبات قريبة</h3><a class="more" routerLink="/schedule">الجدول</a></div>
        <div class="list">
          @for (p of upcoming(); track p.id) {
            <a class="list-item" [routerLink]="['/projects', p.id]">
              <div class="ic"><app-icon name="calendar" /></div>
              <div class="t">
                <b>{{ p.title }}</b>
                <span>{{ clientName(p.clientId) }} • {{ techName(p.technicianId) }}</span>
              </div>
              <div class="end">
                <div class="small" style="font-weight:700">{{ fmtShort(p.installDate) }}</div>
                <span class="chip chip-{{ p.status === 'in_progress' ? 'progress' : 'scheduled' }}">{{ label(p.status) }}</span>
              </div>
            </a>
          } @empty {
            <div class="empty">مفيش تركيبات مجدولة</div>
          }
        </div>
      </div>
    </div>

    <div class="grid grid-2 mt-3">
      <div class="card">
        <div class="card-head"><h3>عروض محتاجة متابعة</h3><a class="more" routerLink="/quotes">كل العروض</a></div>
        <div class="list">
          @for (q of followUp(); track q.id) {
            <a class="list-item" [routerLink]="['/quotes', q.id]">
              <div class="ic"><app-icon name="file" /></div>
              <div class="t"><b>{{ clientName(q.clientId) }}</b><span>{{ q.number }} • اتبعت {{ fmtShort(q.date) }}</span></div>
              <div class="end"><div class="small" style="font-weight:700">{{ money(total(q)) }}</div></div>
            </a>
          } @empty {
            <div class="empty">مفيش عروض مستنية رد</div>
          }
        </div>
      </div>

      <div class="card">
        <div class="card-head"><h3>آخر المدفوعات</h3><a class="more" routerLink="/invoices">الفواتير</a></div>
        <div class="list">
          @for (p of recentPayments(); track p.id) {
            <div class="list-item">
              <div class="ic" style="background:var(--success-soft);color:var(--success)"><app-icon name="money" /></div>
              <div class="t"><b>{{ clientName(clientOf(p.projectId)) }}</b><span>{{ fmtDate(p.date) }}</span></div>
              <div class="end"><div class="small" style="font-weight:700;color:var(--success)">{{ money(p.amount) }}</div></div>
            </div>
          } @empty {
            <div class="empty">مفيش مدفوعات مسجلة</div>
          }
        </div>
      </div>
    </div>
  `,
})
export class DashboardPage {
  readonly db = inject(Db);
  readonly money = money; readonly num = num; readonly fmtShort = fmtShort; readonly fmtDate = fmtDate;
  readonly clientName = (id: string) => clientName(this.db.state(), id);
  readonly techName = (id: string) => techName(this.db.state(), id);
  readonly total = (q: any) => (q.items || []).reduce((t: number, i: any) => t + i.qty * i.price, 0) - (q.discount || 0);
  readonly label = (s: string) => (PROJECT_LABEL as any)[s] || s;

  readonly authName = computed(() => this.db.state().users.find(u => u.username === 'admin')?.name?.split(' ')[0] || '');
  readonly todayLabel = () => fmtDate(today());
  readonly monthKey = () => today().slice(0, 7);
  readonly monthName = () => monthLabel(this.monthKey());
  readonly month = computed(() => monthProjects(this.db.state(), this.monthKey()));
  readonly receivables = computed(() => totalReceivables(this.db.state()));
  readonly acc = computed(() => acceptanceRate(this.db.state()));
  readonly monthRevenue = computed(() =>
    this.db.state().payments.filter(p => (p.date || '').startsWith(this.monthKey())).reduce((t, p) => t + p.amount, 0));

  readonly bars = computed(() => {
    const data = revenueByMonth(this.db.state(), lastMonths(6));
    const max = Math.max(1, ...data.map(d => d.value));
    return data.map(d => ({ ...d, label: monthLabel(d.key), max }));
  });
  barHeight(v: number) {
    const max = Math.max(1, ...this.bars().map(b => b.value));
    return Math.max(3, Math.round((v / max) * 100));
  }
  readonly upcoming = computed(() =>
    this.db.state().projects
      .filter(p => p.installDate && (p.status === 'scheduled' || p.status === 'in_progress' || p.status === 'new'))
      .sort((a, b) => a.installDate.localeCompare(b.installDate)).slice(0, 5));

  readonly followUp = computed(() =>
    this.db.state().quotes.filter(q => q.status === 'sent').sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5));

  readonly recentPayments = computed(() =>
    [...this.db.state().payments].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5));

  clientOf(projectId: string) {
    return this.db.state().projects.find(p => p.id === projectId)?.clientId || '';
  }
}
