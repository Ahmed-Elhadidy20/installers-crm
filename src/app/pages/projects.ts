import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Db } from '../core/db';
import { Auth } from '../core/auth';
import { Icon } from '../ui/icon';
import { fmtDate, money } from '../core/fmt';
import { PROJECT_LABEL, ProjectStatus } from '../core/models';
import { clientName, projectPaid, projectRemaining, techName } from '../core/calc';

@Component({
  selector: 'app-projects',
  imports: [RouterLink, Icon],
  template: `
    <div class="page-head">
      <div><h1>المشاريع والتركيب</h1><div class="sub">{{ rows().length }} مشروع</div></div>
    </div>
    <div class="tabs">
      @for (f of filters; track f.key) {
        <button [class.on]="status() === f.key" (click)="status.set(f.key)">{{ f.label }} ({{ count(f.key) }})</button>
      }
    </div>
    <div class="card">
      <div class="table-wrap">
        <table class="tbl">
          <thead><tr><th>المشروع</th><th>العميل</th><th class="hide-xs">التركيب</th><th class="hide-xs">الفني</th><th>القيمة</th><th>المتبقي</th><th>الحالة</th></tr></thead>
          <tbody>
            @for (p of rows(); track p.id) {
              <tr>
                <td><a [routerLink]="['/projects', p.id]" style="font-weight:600">{{ p.title }}</a><div class="small muted">{{ p.number }}</div></td>
                <td>{{ name(p.clientId) }}</td>
                <td class="hide-xs small">{{ p.installDate ? fmtDate(p.installDate) : 'لسه' }}</td>
                <td class="hide-xs small">{{ tech(p.technicianId) }}</td>
                <td class="num">{{ money(p.value) }}</td>
                <td class="num" [style.color]="rem(p) > 0 ? 'var(--danger)' : 'var(--success)'">{{ money(rem(p)) }}</td>
                <td><span class="chip chip-{{ p.status === 'in_progress' ? 'progress' : p.status }}">{{ label(p.status) }}</span></td>
              </tr>
            } @empty { <tr><td colspan="7"><div class="empty">مفيش مشاريع في القسم ده</div></td></tr> }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class ProjectsPage {
  readonly db = inject(Db);
  readonly money = money; readonly fmtDate = fmtDate;
  readonly label = (s: ProjectStatus) => PROJECT_LABEL[s];
  readonly name = (id: string) => clientName(this.db.state(), id);
  readonly tech = (id: string) => techName(this.db.state(), id);
  readonly rem = (p: any) => projectRemaining(this.db.state(), p);
  readonly status = signal<'all' | ProjectStatus>('all');
  readonly filters = [
    { key: 'all' as const, label: 'الكل' }, { key: 'new' as const, label: 'جديد' },
    { key: 'scheduled' as const, label: 'مجدول' }, { key: 'in_progress' as const, label: 'جاري' },
    { key: 'done' as const, label: 'خلص' },
  ];
  count(k: 'all' | ProjectStatus) {
    return k === 'all' ? this.db.state().projects.length : this.db.state().projects.filter(p => p.status === k).length;
  }
  readonly rows = computed(() => {
    const s = this.status();
    const list = [...this.db.state().projects].sort((a, b) => (b.installDate || '').localeCompare(a.installDate || ''));
    return s === 'all' ? list : list.filter(p => p.status === s);
  });
}
