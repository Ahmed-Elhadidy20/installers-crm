import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';
import { Auth } from './core/auth';
import { Db } from './core/db';
import { Trial } from './core/trial';
import { clearDemoSession, isDemoSession } from './core/demo';
import { Icon } from './ui/icon';
import { TrialGate } from './pages/trial-gate';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, TrialGate],
  template: `
    @if (auth.initializing()) {
      <div class="login-page"><div class="muted" style="color:#94a3b8">بيفتح…</div></div>
    } @else if (!auth.isLoggedIn()) {
      <!-- صفحات عامة: صفحة البيع، الدخول، والديمو -->
      <router-outlet />
    } @else {
      <div class="shell">
        @if (menuOpen()) { <div class="scrim" (click)="menuOpen.set(false)"></div> }
        <aside class="sidebar" [class.open]="menuOpen()">
          <div class="brand">
            <div class="logo">ح</div>
            <div>
              <b>{{ db.state().company.name }}</b>
              <span>{{ db.state().company.tagline }}</span>
            </div>
          </div>
          <nav (click)="menuOpen.set(false)">
            <div class="nav-group">الشغل اليومي</div>
            <a routerLink="/dashboard" routerLinkActive="active"><app-icon name="home" /> لوحة التحكم</a>
            <a routerLink="/clients" routerLinkActive="active"><app-icon name="users" /> العملاء</a>
            <a routerLink="/quotes" routerLinkActive="active"><app-icon name="file" /> عروض الأسعار</a>
            <a routerLink="/projects" routerLinkActive="active"><app-icon name="wrench" /> المشاريع والتركيب</a>
            <a routerLink="/schedule" routerLinkActive="active"><app-icon name="calendar" /> جدول التركيب</a>
            <div class="nav-group">المتابعة</div>
            <a routerLink="/warranty" routerLinkActive="active"><app-icon name="shield" /> الضمان والصيانة</a>
            <a routerLink="/invoices" routerLinkActive="active"><app-icon name="receipt" /> الفواتير والمدفوعات</a>
            <a routerLink="/reports" routerLinkActive="active"><app-icon name="chart" /> التقارير</a>
            <a routerLink="/settings" routerLinkActive="active"><app-icon name="settings" /> الإعدادات</a>
          </nav>
          <div class="side-foot">
            <div class="user-card">
              <div class="avatar">{{ (auth.user()?.name || '؟').slice(0, 1) }}</div>
              <div>
                <b>{{ auth.user()?.name }}</b>
                <span>{{ auth.isAdmin() ? 'مدير النظام' : 'عرض فقط' }}</span>
              </div>
              <button class="out" (click)="logout()" title="خروج"><app-icon name="logout" /></button>
            </div>
          </div>
        </aside>

        <div class="main">
          @if (db.demo) {
            <div class="demo-bar">
              <span><b>وضع تجريبي (ديمو)</b> — كل اللي بتعمله هنا مش بيتحفظ، وبيتشال أول ما تقفل الصفحة.</span>
              <button class="btn btn-sm" (click)="exitDemo()">خروج من الديمو</button>
            </div>
          }
          @if (db.loadError()) {
            <div class="alert alert-error" style="margin:12px 16px 0">{{ db.loadError() }}</div>
          }
          @if (!db.online()) {
            <div class="alert alert-warn" style="margin:12px 16px 0">
              مفيش نت دلوقتي — أي تغيير بيتحفظ على الجهاز، وهيتزامن أول ما النت يرجع.
            </div>
          }
          @if (db.unsynced() > 0) {
            <div class="alert alert-warn" style="margin:12px 16px 0">
              فيه {{ db.unsynced() }} تغيير لسه بيتزامن مع السحابة…
            </div>
          }
          @if (db.saveError()) {
            <div class="alert alert-error" style="margin:12px 16px 0;display:flex;gap:10px;align-items:center;flex-wrap:wrap">
              <span style="flex:1">{{ db.saveError() }}</span>
              <button class="btn btn-sm" style="background:#fff;border:1px solid #f6d4d4;color:#991b1b" (click)="db.retryNow()">إعادة المحاولة</button>
            </div>
          }
          <header class="topbar">
            <button class="menu-btn" (click)="menuOpen.set(true)" aria-label="القائمة"><app-icon name="menu" /></button>
            <div>
              <h2>{{ title() }}</h2>
              <div class="crumb">{{ db.state().company.name }}</div>
            </div>
            <div class="spacer"></div>
            @if (auth.isAdmin()) {
              <a class="btn btn-primary btn-sm" routerLink="/quotes/new"><app-icon name="plus" /> عرض سعر جديد</a>
            }
          </header>
          <main class="content">
            @if (trial.blocked()) {
              <app-trial-gate />
            } @else if (db.ready()) {
              <router-outlet />
            } @else {
              <div class="empty">بيحمّل البيانات…</div>
            }
          </main>
        </div>

        <nav class="bottom-nav">
          <a routerLink="/dashboard" routerLinkActive="active"><app-icon name="home" /> الرئيسية</a>
          <a routerLink="/clients" routerLinkActive="active"><app-icon name="users" /> العملاء</a>
          <a routerLink="/quotes" routerLinkActive="active"><app-icon name="file" /> العروض</a>
          <a routerLink="/schedule" routerLinkActive="active"><app-icon name="calendar" /> التركيب</a>
          <a routerLink="/reports" routerLinkActive="active"><app-icon name="chart" /> التقارير</a>
        </nav>
      </div>
    }
  `,
  styles: [`
    .demo-bar {
      display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
      background: #1e293b; color: #e2e8f0; padding: 8px 14px; font-size: 12.5px;
      position: sticky; top: 0; z-index: 25;
    }
    .demo-bar span { flex: 1; min-width: 220px; }
    .demo-bar b { color: #fbbf24; }
    .demo-bar .btn { background: rgba(255,255,255,.1); color: #fff; border: 1px solid rgba(255,255,255,.22); }
  `],
})
export class App {
  readonly auth = inject(Auth);
  readonly db = inject(Db);
  readonly trial = inject(Trial);
  private router = inject(Router);
  readonly menuOpen = signal(false);
  readonly title = signal('لوحة التحكم');

  private readonly titles: Record<string, string> = {
    dashboard: 'لوحة التحكم', clients: 'العملاء', quotes: 'عروض الأسعار', projects: 'المشاريع والتركيب',
    schedule: 'جدول التركيب', warranty: 'الضمان والصيانة', invoices: 'الفواتير والمدفوعات',
    reports: 'التقارير', settings: 'الإعدادات',
  };

  constructor() {
    // لو الجلسة جلسة ديمو والنظام لسه مش داخل (لينك ?demo=1)، بندخل الديمو على طول
    if (!this.auth.isLoggedIn() && isDemoSession()) {
      this.auth.enterDemo();
      setTimeout(() => void this.router.navigate(['/dashboard']), 0);
    }
    this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe((e: any) => {
      const seg = (e.urlAfterRedirects || '').split('?')[0].split('/').filter(Boolean)[0] || 'dashboard';
      this.title.set(this.titles[seg] || 'لوحة التحكم');
      this.menuOpen.set(false);
    });
  }

  async logout() {
    if (this.db.demo) { this.exitDemo(); return; }
    await this.auth.logout();
    void this.router.navigate(['/welcome']);
  }

  exitDemo() {
    clearDemoSession();
    window.location.hash = '#/welcome';
    window.location.reload();
  }
}
