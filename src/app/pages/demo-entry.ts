import { Component } from '@angular/core';
import { setDemoSession } from '../core/demo';

/**
 * لينك الديمو (#/demo): بيفتح جلسة ديمو في التاب ويعيد تحميل الصفحة،
 * فالنظام بيقوم على بيانات الديمو من غير أي حساب حقيقي.
 */
@Component({
  selector: 'app-demo-entry',
  template: `<div class="demo-splash">بيفتح الديمو…</div>`,
  styles: [`.demo-splash{min-height:60vh;display:grid;place-items:center;color:var(--muted);font-size:15px}`],
})
export class DemoEntryPage {
  constructor() {
    setDemoSession(true);
    window.location.hash = '#/dashboard';
    window.location.reload();
  }
}
