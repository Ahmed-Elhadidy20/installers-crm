import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Auth } from '../core/auth';
import { setDemoSession } from '../core/demo';

/**
 * لينك الديمو (#/demo): بيفتح جلسة ديمو في التاب وبيدخل النظام كامل بصلاحية مدير،
 * من غير أي حساب حقيقي ومن غير إعادة تحميل.
 */
@Component({
  selector: 'app-demo-entry',
  template: `<div class="demo-splash">بيفتح الديمو…</div>`,
  styles: [`.demo-splash{min-height:60vh;display:grid;place-items:center;color:var(--muted);font-size:15px}`],
})
export class DemoEntryPage {
  private auth = inject(Auth);
  private router = inject(Router);

  constructor() {
    setDemoSession(true);
    this.auth.enterDemo();
    void this.router.navigate(['/dashboard']);
  }
}
