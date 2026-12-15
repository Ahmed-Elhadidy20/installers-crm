import { FormsModule } from '@angular/forms';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Db } from '../core/db';
import { Auth } from '../core/auth';
import { Icon } from '../ui/icon';
import { fmtDate, money, today, weekday, daysBetween } from '../core/fmt';
import { PROJECT_LABEL, ProjectStatus } from '../core/models';
import { clientName, techName } from '../core/calc';

@Component({
  selector: 'app-schedule',
  imports: [FormsModule, RouterLink, Icon],
  template: `
    <div class="page-head">
      <div><h1>جدول التركيب</h1><div class="sub">التركيبات المرتبة حسب اليوم — {{ groups().length }} يوم فيه شغل</div></div>
    </div>

    <div class="stack">
      @for (g of groups(); track g.date) {
        <div class="card">
          <div class="card-head">
            <div class="ic" style="width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:#0f172a;color:#f59e0b">
              <app-icon name="calendar" />
            </div>
            <div>
              <h3>{{ fmtDate(g.date) }}</h3>
              <div class="small muted">{{ weekday(g.date) }} • {{ g.items.length }} تركيب</div>
            </div>
            <div class="spacer"></div>
            <span class="chip chip-{{ dayChip(g.date) }}">{{ dayLabel(g.date) }}</span>
          </div>
          <div class="list">
            @for (p of g.items; track p.id) {
              <div class="list-item">
                <div class="ic"><app-icon name="pin" /></div>
                <div class="t">
                  <a [routerLink]="['/projects', p.id]" style="font-weight:600">{{ p.title }}</a>
                  <span>{{ clientName(p.clientId) }} • {{ address(p.clientId) }}</span>
                </div>
                <div class="end" style="display:flex;align-items:center;gap:8px">
                  <span class="pill-soft hide-xs">{{ techName(p.technicianId) }}</span>
                  @if (auth.canWrite()) {
                    <input class="input" style="width:120px;padding:6px 8px;font-size:12.5px" [ngModel]="label(p.status)" (ngModelChange)="setStatusText(p, $event)" list="dl-pstatus" placeholder="الحالة" />
                    <datalist id="dl-pstatus"><option value="مجدول"></option><option value="جاري"></option><option value="خلص"></option></datalist>
                  } @else {
                    <span class="chip chip-{{ p.status === 'in_progress' ? 'progress' : p.status }}">{{ label(p.status) }}</span>
                  }
                </div>
              </div>
            }
          </div>
        </div>
      } @empty { <div class="card"><div class="empty">مفيش تركيبات مجدولة</div></div> }
    </div>
  `,
})
export class SchedulePage {
  readonly db = inject(Db);
  readonly auth = inject(Auth);
  readonly fmtDate = fmtDate; readonly weekday = weekday; readonly money = money;
  readonly label = (s: ProjectStatus) => PROJECT_LABEL[s];
  readonly clientName = (id: string) => clientName(this.db.state(), id);
  readonly techName = (id: string) => techName(this.db.state(), id);
  address(clientId: string) { return this.db.state().clients.find(c => c.id === clientId)?.address || ''; }

  readonly groups = computed(() => {
    const map = new Map<string, any[]>();
    this.db.state().projects
      .filter(p => p.installDate && p.status !== 'cancelled')
      .sort((a, b) => a.installDate.localeCompare(b.installDate))
      .forEach(p => { const l = map.get(p.installDate) || []; l.push(p); map.set(p.installDate, l); });
    return [...map.entries()].map(([date, items]) => ({ date, items }));
  });

  dayChip(d: string) { const n = daysBetween(today(), d); return n < 0 ? 'done' : n === 0 ? 'scheduled' : n <= 3 ? 'sent' : 'draft'; }
  dayLabel(d: string) {
    const n = daysBetween(today(), d);
    if (n === 0) return 'النهاردة'; if (n === 1) return 'بكرة'; if (n < 0) return 'فات';
    return `بعد ${n} يوم`;
  }
  setStatusText(p: any, text: string) {
    const t = (text || '').trim();
    const statuses: ProjectStatus[] = ['scheduled', 'in_progress', 'done'];
    const hit = statuses.find(s => this.label(s) === t) || statuses.find(s => t && this.label(s).includes(t));
    if (hit) this.setStatus(p, hit);
  }

  setStatus(p: any, s: ProjectStatus) { this.db.saveProject({ ...p, status: s }); }
}
