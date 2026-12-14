import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Db } from '../core/db';
import { Icon } from '../ui/icon';
import { fmtDate, money } from '../core/fmt';
import { quoteSubtotal, quoteTotal } from '../core/calc';

@Component({
  selector: 'app-quote-print',
  imports: [RouterLink, Icon],
  template: `
    @if (q(); as quote) {
      <div class="no-print row" style="margin-bottom:14px">
        <a class="btn" [routerLink]="['/quotes', quote.id]"><app-icon name="back" /> رجوع</a>
        <div class="spacer"></div>
        <button class="btn btn-primary" (click)="print()"><app-icon name="printer" /> طباعة / حفظ PDF</button>
      </div>

      <div class="card print-sheet" style="padding:34px 36px">
        <div class="row" style="align-items:flex-start;border-bottom:2px solid #0f172a;padding-bottom:16px">
          <div>
            <div style="font-size:21px;font-weight:800">{{ db.state().company.name }}</div>
            <div class="small muted">{{ db.state().company.tagline }}</div>
            <div class="small" style="margin-top:6px">{{ db.state().company.address }} • {{ db.state().company.phone }}</div>
            @if (db.state().company.commercialReg) { <div class="small muted">السجل التجاري: {{ db.state().company.commercialReg }}</div> }
            @if (db.state().company.taxId) { <div class="small muted">الرقم الضريبي: {{ db.state().company.taxId }}</div> }
          </div>
          <div style="margin-inline-start:auto;text-align:left">
            <div style="font-size:18px;font-weight:800">عرض سعر</div>
            <div class="small">{{ quote.number }}</div>
            <div class="small muted">{{ fmtDate(quote.date) }}</div>
            <div class="small muted">صالح حتى {{ fmtDate(quote.validUntil) }}</div>
          </div>
        </div>

        <div style="margin:18px 0;background:#f8fafc;border-radius:10px;padding:12px 14px">
          <div class="small muted">السيد / السادة</div>
          <div style="font-weight:700;font-size:16px">{{ clientName() }}</div>
          <div class="small muted">{{ clientAddress() }} • {{ clientPhone() }}</div>
        </div>

        <table class="tbl" style="border:1px solid #e6eaf1;border-radius:10px;overflow:hidden">
          <thead><tr><th style="width:38px">#</th><th>البيان</th><th style="width:70px">الكمية</th><th style="width:110px">سعر الوحدة</th><th style="width:120px">الإجمالي</th></tr></thead>
          <tbody>
            @for (i of quote.items; track i.id; let n = $index) {
              <tr><td class="num">{{ n + 1 }}</td><td>{{ i.name }}</td><td class="num">{{ i.qty }}</td>
                <td class="num">{{ money(i.price) }}</td><td class="num" style="font-weight:600">{{ money(i.qty * i.price) }}</td></tr>
            }
          </tbody>
        </table>

        <div class="row" style="margin-top:16px;align-items:flex-start">
          <div style="flex:1;font-size:13px;color:#475569">
            <b style="color:#0f172a">ملاحظات:</b>
            <div style="white-space:pre-wrap">{{ quote.notes || 'الأسعار سارية حتى التاريخ المذكور. مدة التنفيذ من 3 إلى 5 أيام عمل من تاريخ الموافقة. الدفع 50% مقدم والباقي بعد التشغيل.' }}</div>
            <div style="margin-top:10px">الضمان: 12 شهر على الأجهزة وسنة على التركيب.</div>
          </div>
          <div style="width:270px">
            <div class="row" style="justify-content:space-between;padding:6px 0"><span class="muted">الإجمالي قبل الخصم</span><b>{{ money(subtotal()) }}</b></div>
            <div class="row" style="justify-content:space-between;padding:6px 0"><span class="muted">الخصم</span><b>{{ money(quote.discount) }}</b></div>
            <div class="row" style="justify-content:space-between;padding:10px 0;border-top:2px solid #0f172a;margin-top:6px">
              <span style="font-weight:700">الإجمالي</span><b style="font-size:18px">{{ money(total()) }}</b>
            </div>
          </div>
        </div>

        <div class="row" style="margin-top:44px;gap:40px">
          <div style="flex:1;border-top:1px dashed #94a3b8;padding-top:8px" class="small muted">توقيع العميل</div>
          <div style="flex:1;border-top:1px dashed #94a3b8;padding-top:8px" class="small muted">عن الشركة</div>
        </div>
      </div>
    } @else {
      <div class="empty">العرض غير موجود</div>
    }
  `,
})
export class QuotePrintPage {
  readonly db = inject(Db);
  private route = inject(ActivatedRoute);
  readonly money = money; readonly fmtDate = fmtDate;
  private id = this.route.snapshot.paramMap.get('id') || '';
  readonly q = computed(() => this.db.state().quotes.find(x => x.id === this.id));
  readonly subtotal = computed(() => quoteSubtotal(this.q() as any));
  readonly total = computed(() => quoteTotal(this.q() as any));
  clientName() { return this.db.state().clients.find(c => c.id === this.q()?.clientId)?.name || '—'; }
  clientAddress() { return this.db.state().clients.find(c => c.id === this.q()?.clientId)?.address || ''; }
  clientPhone() { return this.db.state().clients.find(c => c.id === this.q()?.clientId)?.phone || ''; }
  print() { window.print(); }
}
