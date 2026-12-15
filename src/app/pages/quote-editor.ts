import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Db } from '../core/db';
import { Auth } from '../core/auth';
import { Icon } from '../ui/icon';
import { ItemKind, KIND_LABEL, Quote, QuoteItem, QUOTE_LABEL } from '../core/models';
import { addDays, money, today } from '../core/fmt';
import { quoteSubtotal, quoteTotal } from '../core/calc';

@Component({
  selector: 'app-quote-editor',
  imports: [FormsModule, RouterLink, Icon],
  template: `
    @if (quote(); as q) {
      <div class="page-head">
        <div>
          <a class="small muted" routerLink="/quotes">← العروض</a>
          <h1>{{ q.number }}</h1>
          <div class="sub">حالة العرض: <span class="chip chip-{{ q.status }}">{{ label(q.status) }}</span></div>
        </div>
        <div class="actions">
          <a class="btn" [routerLink]="['/quotes', q.id, 'print']"><app-icon name="printer" /> طباعة / PDF</a>
          @if (auth.canWrite()) {
            <button class="btn" (click)="save()">حفظ</button>
            @if (q.status === 'draft') { <button class="btn btn-dark" (click)="saveAndSend()">حفظ وإرسال</button> }
            @if (q.status === 'sent') { <button class="btn btn-primary" (click)="accept()">قبول وتحويل لمشروع</button> }
          }
        </div>
      </div>

      @if (msg()) {
        <div class="alert alert-warn" style="margin-bottom:12px">{{ msg() }}</div>
      }

      <div class="grid grid-2 split" style="align-items:start">
        <div class="card">
          <div class="card-head"><h3>بنود العرض</h3>
            @if (auth.canWrite()) { <button class="btn btn-sm more" (click)="addItem()"><app-icon name="plus" /> بند</button> }
          </div>
          <div class="table-wrap">
            <table class="tbl stack">
              <thead><tr><th>النوع</th><th>البيان</th><th style="width:70px">الكمية</th><th style="width:110px">السعر</th><th>الإجمالي</th><th></th></tr></thead>
              <tbody>
                @for (i of q.items; track i.id; let idx = $index) {
                  <tr>
                    <td class="field" data-label="النوع">
                      <input class="input" [ngModel]="kindLabel(i.kind)" (ngModelChange)="setKindText(idx, $event)" list="dl-kind" [disabled]="!auth.canWrite()" placeholder="اكتب نوع البند" />
                    </td>
                    <td class="field" data-label="البيان"><input class="input" [(ngModel)]="i.name" [disabled]="!auth.canWrite()" placeholder="وصف البند" /></td>
                    <td class="field" data-label="الكمية"><input class="input" type="number" min="1" [(ngModel)]="i.qty" [disabled]="!auth.canWrite()" /></td>
                    <td class="field" data-label="السعر"><input class="input" type="number" min="0" [(ngModel)]="i.price" [disabled]="!auth.canWrite()" /></td>
                    <td class="num" style="font-weight:600" data-label="الإجمالي">{{ money(i.qty * i.price) }}</td>
                    <td>
                      @if (auth.canWrite()) { <button class="btn btn-sm btn-icon btn-danger" (click)="removeItem(idx)"><app-icon name="trash" /></button> }
                    </td>
                  </tr>
                } @empty {
                  <tr><td colspan="6"><div class="empty">ابدأ بإضافة بند للعرض</div></td></tr>
                }
              </tbody>
            </table>
          </div>
          <div class="card-pad" style="border-top:1px solid var(--line)">
            <div class="row wrap">
              <span class="muted small">الإجمالي قبل الخصم: <b style="color:var(--ink)">{{ money(subtotal()) }}</b></span>
              <div class="spacer"></div>
              <div class="field" style="max-width:170px">
                <label>خصم (ج.م)</label>
                <input class="input" type="number" min="0" [(ngModel)]="q.discount" [disabled]="!auth.canWrite()" />
              </div>
              <div style="text-align:left">
                <div class="small muted">الإجمالي النهائي</div>
                <div style="font-size:22px;font-weight:800">{{ money(total()) }}</div>
              </div>
            </div>
          </div>
        </div>

        <div class="stack">
          <div class="card card-pad stack">
            <h3>بيانات العرض</h3>
            <div class="field"><label>العميل</label>
              <input class="input" [ngModel]="clientName(q.clientId)" (ngModelChange)="setClientText($event)" list="dl-client" [disabled]="!auth.canWrite()" placeholder="اكتب اسم العميل" />
              <datalist id="dl-client">
                @for (c of db.state().clients; track c.id) { <option [value]="c.name"></option> }
              </datalist>
            </div>
            <div class="grid grid-2">
              <div class="field"><label>التاريخ</label><input class="input" type="date" [(ngModel)]="q.date" [disabled]="!auth.canWrite()" /></div>
              <div class="field"><label>صالح حتى</label><input class="input" type="date" [(ngModel)]="q.validUntil" [disabled]="!auth.canWrite()" /></div>
            </div>
            <div class="field"><label>ملاحظات للعميل</label>
              <textarea class="textarea" [(ngModel)]="q.notes" [disabled]="!auth.canWrite()" placeholder="مدة التنفيذ، طريقة الدفع، أي تفاصيل"></textarea>
            </div>
          </div>

          @if (q.status === 'sent' && auth.canWrite()) {
            <div class="card card-pad">
              <div class="small muted">العميل رد؟</div>
              <div class="row mt-2">
                <button class="btn btn-sm" (click)="setStatus('rejected')">مرفوض</button>
                <button class="btn btn-sm btn-primary" (click)="accept()">مقبول</button>
              </div>
            </div>
          }
        </div>
      </div>
    } @else {
      <div class="empty">العرض غير موجود</div>
    }
  `,
})
export class QuoteEditorPage {
  readonly db = inject(Db);
  readonly auth = inject(Auth);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  readonly money = money;
  readonly kinds: ItemKind[] = ['camera', 'dvr', 'cable', 'install', 'other'];
  readonly kindLabel = (k: ItemKind) => KIND_LABEL[k];
  readonly label = (s: any) => (QUOTE_LABEL as any)[s] || s;

  private id = this.route.snapshot.paramMap.get('id') || '';

  readonly quote = signal<Quote | null>(null);
  readonly msg = signal('');

  constructor() { void this.init(); }

  /** A new quote takes its number from the counter document, so this waits for it. */
  private async init() {
    if (this.id && this.id !== 'new') {
      const found = this.db.state().quotes.find(q => q.id === this.id);
      this.quote.set(found ? JSON.parse(JSON.stringify(found)) as Quote : null);
    } else {
      this.quote.set(await this.db.newQuote());
    }
  }
  readonly subtotal = computed(() => quoteSubtotal(this.quote() as Quote));
  readonly total = computed(() => quoteTotal(this.quote() as Quote));

  clientName(id: string) { return this.db.state().clients.find(c => c.id === id)?.name || ''; }

  /** Typing a client name picks the client; an unknown name clears the choice. */
  setClientText(text: string) {
    const q = this.quote(); if (!q) return;
    const t = (text || '').trim();
    const hit = this.db.state().clients.find(c => c.name === t)
      || this.db.state().clients.find(c => t && c.name.includes(t));
    this.quote.set({ ...q, clientId: hit ? hit.id : '' });
  }

  /** The item kind is typed too, with the known kinds offered as suggestions. */
  setKindText(i: number, text: string) {
    const q = this.quote(); if (!q) return;
    const t = (text || '').trim();
    const hit = this.kinds.find(k => this.kindLabel(k) === t)
      || this.kinds.find(k => t && this.kindLabel(k).includes(t));
    const items = q.items.map((it, x) => (x === i ? { ...it, kind: (hit || 'other') as ItemKind } : it));
    this.quote.set({ ...q, items });
  }

  addItem() {
    const q = this.quote(); if (!q) return;
    const item: QuoteItem = { id: 'qi-' + Date.now().toString(36), kind: 'camera', name: '', qty: 1, price: 0 };
    this.quote.set({ ...q, items: [...q.items, item] });
  }
  removeItem(i: number) {
    const q = this.quote(); if (!q) return;
    this.quote.set({ ...q, items: q.items.filter((_, x) => x !== i) });
  }
  setKind(i: number, kind: ItemKind) {
    const q = this.quote(); if (!q) return;
    const items = q.items.map((it, x) => (x === i ? { ...it, kind } : it));
    this.quote.set({ ...q, items });
  }
  /** Every field a person types is checked before it is stored. */
  private problem(q: Quote): string {
    if (!q.clientId) return 'اختر العميل الأول';
    if (q.date && !Db.isDate(q.date)) return 'تاريخ العرض مش صحيح';
    if (q.validUntil && !Db.isDate(q.validUntil)) return 'تاريخ انتهاء العرض مش صحيح';
    if (q.validUntil && q.date && q.validUntil < q.date) return 'تاريخ الانتهاء قبل تاريخ العرض';
    for (const it of q.items) {
      if (!(Number(it.qty) > 0)) return 'كل بند لازم كمية أكبر من صفر';
      if (!(Number(it.price) >= 0)) return 'سعر البند مش ممكن يكون سالب';
    }
    if (!(Number(q.discount) >= 0)) return 'الخصم مش ممكن يكون سالب';
    if (Number(q.discount) > quoteSubtotal(q)) return 'الخصم أكبر من إجمالي البنود';
    return '';
  }

  save() {
    const q = this.quote(); if (!q) return;
    const problem = this.problem(q);
    if (problem) { this.msg.set(problem); return; }
    this.msg.set('');
    if (!q.validUntil) q.validUntil = addDays(q.date || today(), 14);
    this.db.saveQuote(q);
    if (!this.id || this.id === 'new') this.router.navigate(['/quotes', q.id]);
  }
  saveAndSend() {
    const q = this.quote(); if (!q) return;
    this.quote.set({ ...q, status: 'sent' });
    this.save();
  }
  setStatus(s: any) {
    const q = this.quote(); if (!q) return;
    this.quote.set({ ...q, status: s });
    this.save();
  }
  async accept() {
    const q = this.quote(); if (!q) return;
    if (!q.clientId) { this.msg.set('اختر العميل الأول'); return; }
    this.db.saveQuote({ ...q, status: 'accepted' });
    const p = await this.db.convertQuote({ ...q, status: 'accepted' });
    this.router.navigate(['/projects', p.id]);
  }
}
