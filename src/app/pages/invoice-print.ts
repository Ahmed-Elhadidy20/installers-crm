import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Db } from '../core/db';
import { Icon } from '../ui/icon';
import { fmtDate, money } from '../core/fmt';
import { invoicePaid } from '../core/calc';
import { METHOD_LABEL } from '../core/models';

@Component({
  selector: 'app-invoice-print',
  imports: [RouterLink, Icon],
  template: `
    @if (inv(); as invoice) {
      <div class="no-print row" style="margin-bottom:14px">
        <a class="btn" [routerLink]="['/invoices']"><app-icon name="back" /> الفواتير</a>
        <div class="spacer"></div>
        <button class="btn btn-primary" (click)="print()"><app-icon name="printer" /> طباعة / حفظ PDF</button>
      </div>

      <div class="card print-sheet" style="padding:34px 36px">
        <div class="row" style="align-items:flex-start;border-bottom:2px solid #0f172a;padding-bottom:16px;gap:16px">
          @if (company().logo) {
            <img [src]="company().logo" alt="لوجو الشركة" style="height:64px;width:auto;object-fit:contain" />
          }
          <div>
            <div style="font-size:21px;font-weight:800">{{ company().name }}</div>
            <div class="small muted">{{ company().tagline }}</div>
            <div class="small" style="margin-top:6px">{{ company().address }} • {{ company().phone }}</div>
            @if (company().commercialReg) { <div class="small muted">السجل التجاري: {{ company().commercialReg }}</div> }
            @if (company().taxId) { <div class="small muted">الرقم الضريبي: {{ company().taxId }}</div> }
          </div>
          <div style="margin-inline-start:auto;text-align:left">
            <div style="font-size:18px;font-weight:800">فاتورة</div>
            <div class="small">{{ invoice.number }}</div>
            <div class="small muted">{{ fmtDate(invoice.date) }}</div>
          </div>
        </div>

        <div style="margin:18px 0;background:#f8fafc;border-radius:10px;padding:12px 14px">
          <div class="small muted">السيد / السادة</div>
          <div style="font-weight:700;font-size:16px">{{ clientName() }}</div>
          <div class="small muted">{{ clientAddress() }} • {{ clientPhone() }}</div>
        </div>

        <table class="tbl" style="border:1px solid #e6eaf1;border-radius:10px;overflow:hidden">
          <thead><tr><th>البيان</th><th style="width:150px">المشروع</th><th style="width:130px">المبلغ</th></tr></thead>
          <tbody>
            <tr>
              <td>{{ invoice.note || 'أعمال توريد وتركيب' }}</td>
              <td class="small">{{ projectTitle() }}</td>
              <td class="num" style="font-weight:600">{{ money(invoice.amount) }}</td>
            </tr>
          </tbody>
        </table>

        <div class="row" style="margin-top:16px;align-items:flex-start">
          <div style="flex:1;font-size:13px;color:#475569">
            <b style="color:#0f172a">المدفوعات على الفاتورة:</b>
            @for (p of invoicePayments(); track p.id) {
              <div style="margin-top:6px">
                {{ fmtDate(p.date) }} — {{ money(p.amount) }} — {{ method(p.method) }}<span class="muted"> ({{ p.number || 'بدون رقم' }})</span>
                <a class="no-print" style="margin-inline-start:8px;color:#0284c7" [routerLink]="['/payments', p.id, 'print']">إيصال</a>
              </div>
            } @empty { <div style="margin-top:6px">مفيش دفعات مسجلة على الفاتورة دي.</div> }
          </div>
          <div style="width:290px">
            @if (taxRate() > 0) {
              <div class="row" style="justify-content:space-between;padding:6px 0"><span class="muted">الصافي قبل الضريبة</span><b>{{ money(net()) }}</b></div>
              <div class="row" style="justify-content:space-between;padding:6px 0"><span class="muted">ضريبة قيمة مضافة {{ taxRate() }}%</span><b>{{ money(tax()) }}</b></div>
            }
            <div class="row" style="justify-content:space-between;padding:10px 0;border-top:2px solid #0f172a;margin-top:6px">
              <span style="font-weight:700">الإجمالي{{ taxRate() > 0 ? ' (شامل الضريبة)' : '' }}</span><b style="font-size:18px">{{ money(invoice.amount) }}</b>
            </div>
            <div class="row" style="justify-content:space-between;padding:6px 0"><span class="muted">المدفوع</span><b style="color:#16a34a">{{ money(paid()) }}</b></div>
            <div class="row" style="justify-content:space-between;padding:6px 0"><span class="muted">المتبقي</span><b style="color:{{ paid() >= invoice.amount ? '#16a34a' : '#dc2626' }}">{{ money(invoice.amount - paid()) }}</b></div>
          </div>
        </div>

        <div class="row" style="margin-top:44px;gap:40px">
          <div style="flex:1;border-top:1px dashed #94a3b8;padding-top:8px" class="small muted">توقيع المستلم</div>
          <div style="flex:1;border-top:1px dashed #94a3b8;padding-top:8px" class="small muted">عن الشركة</div>
        </div>
      </div>
    } @else {
      <div class="empty">الفاتورة غير موجودة</div>
    }
  `,
})
export class InvoicePrintPage {
  readonly db = inject(Db);
  private route = inject(ActivatedRoute);
  readonly money = money; readonly fmtDate = fmtDate;
  private id = this.route.snapshot.paramMap.get('id') || '';
  readonly inv = computed(() => this.db.state().invoices.find(x => x.id === this.id));
  readonly company = computed(() => this.db.state().company);
  readonly taxRate = computed(() => Number(this.company().taxRate || 0));
  readonly invoicePayments = computed(() => this.db.state().payments.filter(p => p.invoiceId === this.id));
  readonly paid = computed(() => invoicePaid(this.db.state(), this.id));
  readonly net = computed(() => {
    const rate = this.taxRate();
    const amount = this.inv()?.amount || 0;
    return rate > 0 ? Math.round((amount / (1 + rate / 100)) * 100) / 100 : amount;
  });
  readonly tax = computed(() => Math.round(((this.inv()?.amount || 0) - this.net()) * 100) / 100);
  clientName() { return this.db.state().clients.find(c => c.id === this.inv()?.clientId)?.name || '—'; }
  clientAddress() { return this.db.state().clients.find(c => c.id === this.inv()?.clientId)?.address || ''; }
  clientPhone() { return this.db.state().clients.find(c => c.id === this.inv()?.clientId)?.phone || ''; }
  projectTitle() { return this.db.state().projects.find(p => p.id === this.inv()?.projectId)?.title || '—'; }
  method(m: string) { return (METHOD_LABEL as any)[m] || m; }
  print() { window.print(); }
}
