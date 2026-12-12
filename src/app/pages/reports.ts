import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Db } from '../core/db';
import { Icon } from '../ui/icon';
import { lastMonths, money, monthLabel, today } from '../core/fmt';
import { acceptanceRate, clientName, monthProjects, projectRemaining, revenueByMonth, totalReceivables } from '../core/calc';

@Component({
  selector: 'app-reports',
  imports: [FormsModule, Icon],
  template: `
    <div class="page-head">
      <div><h1>التقارير</h1><div class="sub">أرقام الشهر اللي بتوريك الشغل ماشي إزاي</div></div>
      <div class="actions">
        <input class="input" type="month" [ngModel]="month()" (ngModelChange)="month.set($event)" style="max-width:180px" />
        <button class="btn" (click)="exportCsv()"><app-icon name="download" /> تصدير CSV</button>
      </div>
    </div>

    <div class="grid grid-4">
      <div class="kpi accent"><div class="label">مشاريع الشهر</div><div class="value">{{ m().count }}</div><div class="delta">{{ money(m().value) }}</div></div>
      <div class="kpi green"><div class="label">إيراد الشهر</div><div class="value">{{ money(monthRevenue()) }}</div></div>
      <div class="kpi red"><div class="label">متبقي على العملاء</div><div class="value">{{ money(receivables()) }}</div></div>
      <div class="kpi blue"><div class="label">معدل قبول العروض</div><div class="value">{{ acc().rate }}%</div><div class="delta">{{ acc().accepted }} مقبول / {{ acc().rejected }} مرفوض</div></div>
    </div>

    <div class="grid grid-2 mt-3" style="grid-template-columns:1.5fr 1fr;align-items:start">
      <div class="card">
        <div class="card-head"><h3>الإيراد آخر 6 شهور</h3></div>
        <div class="card-pad">
          <div class="bars">
            @for (b of bars(); track b.key) {
              <div class="bar-col">
                <div class="bar-val">{{ b.value ? (b.value / 1000).toFixed(0) + 'k' : '' }}</div>
                <div class="bar" [class.zero]="!b.value" [style.height.%]="height(b.value)"></div>
                <div class="bar-label">{{ b.label }}</div>
              </div>
            }
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h3>حالة العروض</h3></div>
        <div class="card-pad donut-wrap">
          <svg class="donut" viewBox="0 0 42 42">
            <circle cx="21" cy="21" r="15.9" fill="none" stroke="#eef2f7" stroke-width="6" />
            <circle cx="21" cy="21" r="15.9" fill="none" stroke="#16a34a" stroke-width="6"
              [attr.stroke-dasharray]="acc().rate + ' ' + (100 - acc().rate)" stroke-dashoffset="25" stroke-linecap="round" />
            <text x="21" y="23.5" text-anchor="middle" style="font-size:7px;font-weight:700;fill:#0f172a">{{ acc().rate }}%</text>
          </svg>
          <div class="legend">
            <div><span class="dot" style="background:#16a34a"></span>مقبول: {{ acc().accepted }}</div>
            <div><span class="dot" style="background:#dc2626"></span>مرفوض: {{ acc().rejected }}</div>
            <div><span class="dot" style="background:#0284c7"></span>مستني رد: {{ acc().sent }}</div>
          </div>
        </div>
      </div>
    </div>

    <div class="grid grid-2 mt-3" style="align-items:start">
      <div class="card">
        <div class="card-head"><h3>أكبر العملاء (إجمالي التعامل)</h3></div>
        <div class="list">
          @for (c of topClients(); track c.id) {
            <div class="list-item">
              <div class="ic"><app-icon name="users" /></div>
              <div class="t"><b>{{ c.name }}</b><span>{{ c.count }} مشروع</span></div>
              <div class="end small" style="font-weight:700">{{ money(c.value) }}</div>
            </div>
          }
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h3>المتبقي على العملاء</h3></div>
        <div class="list">
          @for (r of receivablesList(); track r.id) {
            <div class="list-item">
              <div class="ic" style="background:var(--danger-soft);color:var(--danger)"><app-icon name="receipt" /></div>
              <div class="t"><b>{{ r.name }}</b><span>{{ r.title }}</span></div>
              <div class="end small" style="font-weight:700;color:var(--danger)">{{ money(r.remaining) }}</div>
            </div>
          } @empty { <div class="empty">مفيش مستحقات</div> }
        </div>
      </div>
    </div>
  `,
})
export class ReportsPage {
  readonly db = inject(Db);
  readonly money = money;
  readonly month = signal(today().slice(0, 7));
  readonly m = computed(() => monthProjects(this.db.state(), this.month()));
  readonly acc = computed(() => acceptanceRate(this.db.state()));
  readonly receivables = computed(() => totalReceivables(this.db.state()));
  readonly monthRevenue = computed(() => this.db.state().payments.filter(p => p.date.startsWith(this.month())).reduce((t, p) => t + p.amount, 0));
  readonly bars = computed(() => revenueByMonth(this.db.state(), lastMonths(6)).map(b => ({ ...b, label: monthLabel(b.key) })));
  height(v: number) { const max = Math.max(1, ...this.bars().map(b => b.value)); return Math.max(3, Math.round((v / max) * 100)); }
  readonly topClients = computed(() => this.db.state().clients.map(c => {
    const projects = this.db.state().projects.filter(p => p.clientId === c.id && p.status !== 'cancelled');
    return { id: c.id, name: c.name, count: projects.length, value: projects.reduce((t, p) => t + p.value, 0) };
  }).filter(c => c.count > 0).sort((a, b) => b.value - a.value).slice(0, 5));
  readonly receivablesList = computed(() => this.db.state().projects
    .map(p => ({ id: p.id, name: clientName(this.db.state(), p.clientId), title: p.title, remaining: projectRemaining(this.db.state(), p) }))
    .filter(r => r.remaining > 0).sort((a, b) => b.remaining - a.remaining).slice(0, 6));

  exportCsv() {
    const s = this.db.state();
    const rows: string[][] = [['المشروع', 'العميل', 'القيمة', 'المدفوع', 'المتبقي', 'تاريخ التركيب']];
    s.projects.forEach(p => {
      const paid = s.payments.filter(x => x.projectId === p.id).reduce((t, x) => t + x.amount, 0);
      rows.push([p.title, clientName(s, p.clientId), String(p.value), String(paid), String(p.value - paid), p.installDate]);
    });
    const csv = '\uFEFF' + rows.map(r => r.map(c => '"' + (c || '').replace(/"/g, '""') + '"').join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'projects-report.csv'; a.click();
    URL.revokeObjectURL(url);
  }
}
