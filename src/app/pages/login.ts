import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Auth } from '../core/auth';
import { Db } from '../core/db';
import { Icon } from '../ui/icon';
import { TRIAL_DAYS, waLink } from '../core/flags';

@Component({
  selector: 'app-login',
  imports: [FormsModule, Icon],
  template: `
    <div class="login-page">
      <div class="login-card">
        <a class="back" href="#/welcome"><app-icon name="back" /> رجوع للصفحة الرئيسية</a>
        <div class="logo">ح</div>
        <h1>{{ db.state().company.name }}</h1>
        <p class="sub">نظام إدارة شركات التركيبات — كاميرات، تيار خفيف، سنترالات</p>

        <form (ngSubmit)="submit()" class="stack" autocomplete="off">
          <div class="field">
            <label>اسم المستخدم</label>
            <input class="input" name="u" [(ngModel)]="username" autocomplete="username" placeholder="admin" />
          </div>
          <div class="field">
            <label>كلمة المرور</label>
            <input class="input" name="p" type="password" [(ngModel)]="password" autocomplete="off" placeholder="••••••" />
          </div>
          @if (error()) { <div class="alert alert-error">{{ error() }}</div> }
          <button class="btn btn-primary" type="submit" style="width:100%;padding:12px" [disabled]="busy()">{{ busy() ? 'بيدخل…' : 'دخول' }}</button>
        </form>

        <div class="demo-box">
          <b>معندكش حساب؟</b>
          <a class="btn" href="#/demo" style="width:100%;justify-content:center;margin:8px 0">جرّب الديمو كامل — من غير تسجيل</a>
          <div class="cred">
            <span>تجربة {{ days }} يوم بتبدأ من أول دخول لحسابك.</span>
            <a [href]="waTrial" target="_blank" rel="noopener">اطلبها واتساب</a>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .login-card { position: relative; }
    .back { display: inline-flex; align-items: center; gap: 4px; font-size: 12.5px; color: var(--muted); margin-bottom: 10px; text-decoration: none; }
    .back:hover { color: var(--ink); }
    .demo-box { margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--line); }
    .demo-box b { font-size: 13px; }
    .demo-box .cred { display: flex; flex-wrap: wrap; gap: 6px 10px; font-size: 12.5px; color: var(--muted); }
    .demo-box .cred a { color: #15803d; font-weight: 700; }
    .demo-box .btn { text-decoration: none; }
  `],
})
export class LoginPage {
  readonly db = inject(Db);
  private auth = inject(Auth);
  username = '';
  password = '';
  readonly days = TRIAL_DAYS;
  readonly waTrial = waLink(`مرحبًا أحمد، عايز أبدأ تجربة ${TRIAL_DAYS} يوم لنظام شركات التركيبات.`);
  readonly error = signal('');
  readonly busy = signal(false);

  async submit() {
    if (this.busy()) return;
    this.error.set(''); this.busy.set(true);
    const err = await this.auth.login(this.username, this.password);
    this.error.set(err);
    this.busy.set(false);
  }
}
