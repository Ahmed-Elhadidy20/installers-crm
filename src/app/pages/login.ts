import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Auth } from '../core/auth';
import { Db } from '../core/db';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  template: `
    <div class="login-page">
      <div class="login-card">
        <div class="logo">ح</div>
        <h1>{{ db.state().company.name }}</h1>
        <p class="sub">نظام إدارة شركات التركيبات — كاميرات، تيار خفيف، سنترالات</p>

        <div class="row" style="gap:8px;margin-bottom:16px">
          <button class="btn btn-dark" style="flex:1" type="button" [disabled]="busy()" (click)="quick('admin')">دخول كمدير</button>
          <button class="btn" style="flex:1" type="button" [disabled]="busy()" (click)="quick('demo')">عرض تجريبي</button>
        </div>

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
          <b>حسابات التجربة</b>
          <div class="cred"><span>مدير النظام</span><span>admin / Admin2026!</span></div>
          <div class="cred"><span>عرض فقط</span><span>demo / Demo2026!</span></div>
        </div>
      </div>
    </div>
  `,
})
export class LoginPage {
  readonly db = inject(Db);
  private auth = inject(Auth);
  username = '';
  password = '';
  readonly error = signal('');
  readonly busy = signal(false);

  async submit() {
    if (this.busy()) return;
    this.error.set(''); this.busy.set(true);
    const err = await this.auth.login(this.username, this.password);
    this.error.set(err);
    this.busy.set(false);
  }

  async quick(user: 'admin' | 'demo') {
    if (this.busy()) return;
    this.username = user;
    this.password = user === 'admin' ? 'Admin2026!' : 'Demo2026!';
    this.error.set(''); this.busy.set(true);
    const err = await this.auth.login(this.username, this.password);
    this.error.set(err);
    this.busy.set(false);
  }
}
