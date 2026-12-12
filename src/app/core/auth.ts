import { Injectable, computed, inject, signal } from '@angular/core';
import { AppUser } from './models';
import { Db } from './db';

const SESSION = 'installers-crm-user';

@Injectable({ providedIn: 'root' })
export class Auth {
  private db = inject(Db);
  readonly user = signal<AppUser | null>(this.loadSession());
  readonly isLoggedIn = computed(() => !!this.user());
  readonly isAdmin = computed(() => this.user()?.role === 'admin');
  readonly canWrite = computed(() => this.user()?.role === 'admin');

  constructor() {
    this.db.readOnly.set(this.user()?.role !== 'admin');
  }

  private loadSession(): AppUser | null {
    try {
      const id = localStorage.getItem(SESSION);
      if (!id) return null;
      const u = this.db.state().users.find(x => x.id === id);
      return u ? { ...u } : null;
    } catch { return null; }
  }

  login(username: string, password: string): string {
    if (!this.db.state().users?.length) this.db.resetDemo();
    const user = (username || '').trim().toLowerCase();
    const pass = (password || '').trim();
    const u = this.db.state().users.find(
      x => x.username.trim().toLowerCase() === user && x.password.trim() === pass
    );
    if (!u) return 'اسم المستخدم أو كلمة المرور غير صحيحة';
    this.user.set({ ...u });
    this.db.readOnly.set(u.role !== 'admin');
    try { localStorage.setItem(SESSION, u.id); } catch { /* ignore */ }
    return '';
  }

  logout() {
    this.user.set(null);
    this.db.readOnly.set(true);
    try { localStorage.removeItem(SESSION); } catch { /* ignore */ }
  }
}
