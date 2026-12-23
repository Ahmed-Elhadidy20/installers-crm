import { Component, inject } from '@angular/core';
import { Auth } from '../core/auth';
import { Db } from '../core/db';
import { Trial } from '../core/trial';
import { TRIAL_DAYS, WHATSAPP_DISPLAY, waLink } from '../core/flags';
import { Icon } from '../ui/icon';

/**
 * شاشة بتقفل النظام لما التجربة تخلص:
 * العميل بيشوف إن شغله محفوظ، وبياخد طريقين: يكمّل على واتساب، أو يطلب نسخة من بياناته.
 */
@Component({
  selector: 'app-trial-gate',
  imports: [Icon],
  template: `
    <div class="gate">
      <div class="gate-card">
        <div class="ico"><app-icon name="clock" /></div>
        <h2>التجربة خلصت</h2>
        <p class="muted">
          حسابك كان في تجربة {{ trial.days }} يوم. شغلك كله محفوظ زي ما هو — عروض الأسعار والمشاريع
          والفواتير والمدفوعات. لو عايز تكمّل، كلّمنا على واتساب وبنسلّمك نفس الحساب ونفس البيانات
          من غير أي إعادة إدخال.
        </p>
        <div class="gate-actions">
          <a class="btn btn-primary" [href]="trial.waContinue" target="_blank" rel="noopener">كمّل الاشتراك على واتساب</a>
          <a class="btn" [href]="trial.waExtend" target="_blank" rel="noopener">اطلب نسخة من بياناتي</a>
        </div>
        <div class="gate-foot">
          التواصل المباشر: واتساب {{ phone }} — {{ company() }}
        </div>
        <button class="btn btn-sm gate-out" (click)="logout()">خروج</button>
      </div>
    </div>
  `,
  styles: [`
    .gate{min-height:72vh;display:grid;place-items:center;padding:20px}
    .gate-card{max-width:520px;width:100%;background:#fff;border:1px solid var(--line);border-radius:20px;box-shadow:var(--shadow);padding:24px;display:grid;gap:12px;justify-items:start}
    .ico{width:46px;height:46px;border-radius:14px;background:var(--accent-soft);color:#b45309;display:grid;place-items:center}
    h2{font-size:21px;margin:0}
    p{margin:0;line-height:1.8}
    .gate-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px}
    .gate-foot{font-size:12.5px;color:var(--muted);margin-top:6px}
    .gate-out{align-self:flex-start}
    a.btn{text-decoration:none}
  `],
})
export class TrialGate {
  readonly trial = inject(Trial);
  private auth = inject(Auth);
  private db = inject(Db);
  readonly phone = WHATSAPP_DISPLAY;
  readonly waHelp = waLink(`مرحبًا أحمد، محتاج مساعدة في حساب التجربة (${TRIAL_DAYS} يوم) لنظام شركات التركيبات.`);

  company() { return this.db.state().company.name; }

  async logout() {
    await this.auth.logout();
    window.location.hash = '#/welcome';
    window.location.reload();
  }
}
