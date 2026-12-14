import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Db } from '../core/db';
import { Icon } from '../ui/icon';
import { fmtDate, money } from '../core/fmt';
import { invoicePaid } from '../core/calc';
import { METHOD_LABEL } from '../core/models';

@Component({
  selector: 'app-payment-print',
  imports: [RouterLink, Icon],
  template: `
    @if (pay(); as payment) {
      <div class="no-print row" style="margin-bottom:14px">
        <a class="btn" [routerLink]="['/invoices']"><app-icon name="back" /> الفواتير</a>
        <div class="spacer"></div>
        <button class="btn btn-primary" (click)="print()"><app-icon name="printer" /> طباعة / حفظ PDF</button>
      </div>

      <div class="card print-sheet" style="padding:34px 36px;max-width:720px">
        <div class="row" style="align-items:flex-start;border-bottom:2px solid #0f172a;padding-bottom:14px;gap:14px">
          @if (company().logo) {
            <img [src]="company().logo" alt="لوجو الشركة" style="height:56px;width:auto;object-fit:contain" />
          }
          <div>
            <div style="font-size:19px;font-weight:800">{{ company().name }}</div>
            <div class="small" style="margin-top:4px">{{ company().address }} • {{ company().phone }}</div>
            @if (company().commercialReg) { <div class="small muted">السجل التجاري: {{ company().commercialReg }}</div> }
            @if (company().taxId) { <div class="small muted">الرقم الضريبي: {{ company().taxId }}</div> }
          </div>
          <div style="margin-inline-start:auto;text-align:left">
            <div style="font-size:17px;font-weight:800">إيصال استلام نقدية</div>
            @if (payment.number) { <div class="small">{{ payment.number }}</div> }
            <div class="small muted">{{ fmtDate(payment.date) }}</div>
          </div>
        </div>

        <div style="margin:16px 0;background:#f8fafc;border-radius:10px;padding:12px 14px">
          <div class="small muted">استلمنا من السيد / السادة</div>
          <div style="font-weight:700;font-size:16px">{{ clientName() }}</div>
          <div class="small muted">{{ clientPhone() }}</div>
        </div>

        <div class="row" style="justify-content:space-between;padding:12px 0;border-bottom:1px solid #e6eaf1">
          <span class="muted">المبلغ</span><b style="font-size:22px">{{ money(payment.amount) }}</b>
        </div>
        <div class="row" style="justify-content:space-between;padding:10px 0;border-bottom:1px solid #e6eaf1">
          <span class="muted">طريقة الدفع</span><b>{{ method(payment.method) }}</b>
        </div>
        <div class="row" style="justify-content:space-between;padding:10px 0;border-bottom:1px solid #e6eaf1">
          <span class="muted">على فاتورة</span><b>{{ invoiceNumber() }}</b>
        </div>
        <div class="row" style="justify-content:space-between;padding:10px 0;border-bottom:1px solid #e6eaf1">
          <span class="muted">المشروع</span><b class="small">{{ projectTitle() }}</b>
        </div>
        <div class="row" style="justify-content:space-between;padding:10px 0">
          <span class="muted">المتبقي على الفاتورة بعد الدفعة</span><b>{{ money(invoiceLeft()) }}</b>
        </div>
        @if (payment.note) { <div class="small muted" style="margin-top:8px">ملاحظات: {{ payment.note }}</div> }

        <div class="row" style="margin-top:40px;gap:40px">
          <div style="flex:1;border-top:1px dashed #94a3b8;padding-top:8px" class="small muted">توقيع المستلم</div>
          <div style="flex:1;border-top:1px dashed #94a3b8;padding-top:8px" class="small muted">عن الشركة</div>
        </div>
      </div>
    } @else {
      <div class="empty">الدفعة غير موجودة</div>
    }
  `,
})
export class PaymentPrintPage {
  readonly db = inject(Db);
  private route = inject(ActivatedRoute);
  readonly money = money; readonly fmtDate = fmtDate;
  private id = this.route.snapshot.paramMap.get('id') || '';
  readonly pay = computed(() => this.db.state().payments.find(x => x.id === this.id));
  readonly company = computed(() => this.db.state().company);
  clientName() {
    const inv = this.db.state().invoices.find(i => i.id === this.pay()?.invoiceId);
    return this.db.state().clients.find(c => c.id === inv?.clientId)?.name || '—';
  }
  clientPhone() {
    const inv = this.db.state().invoices.find(i => i.id === this.pay()?.invoiceId);
    return this.db.state().clients.find(c => c.id === inv?.clientId)?.phone || '';
  }
  invoiceNumber() { return this.db.state().invoices.find(i => i.id === this.pay()?.invoiceId)?.number || '—'; }
  projectTitle() { return this.db.state().projects.find(p => p.id === this.pay()?.projectId)?.title || '—'; }
  invoiceLeft() {
    const inv = this.db.state().invoices.find(i => i.id === this.pay()?.invoiceId);
    if (!inv) return 0;
    return inv.amount - invoicePaid(this.db.state(), inv.id);
  }
  method(m: string) { return (METHOD_LABEL as any)[m] || m; }
  print() { window.print(); }
}
