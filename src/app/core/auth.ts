import { Injectable, computed, inject, signal } from '@angular/core';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { AppUser, Role } from './models';
import { Db } from './db';
import { auth, EMAIL_DOMAIN, firestore, STORE_ID } from './firebase';

@Injectable({ providedIn: 'root' })
export class Auth {
  private db = inject(Db);
  readonly user = signal<AppUser | null>(null);
  readonly isLoggedIn = computed(() => !!this.user());
  readonly isAdmin = computed(() => this.user()?.role === 'admin');
  readonly canWrite = computed(() => this.user()?.role === 'admin');
  readonly initializing = signal(true);

  constructor() {
    onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        this.user.set(null);
        this.db.readOnly.set(true);
        this.initializing.set(false);
        return;
      }
      const role = await this.roleOf(fbUser.uid);
      const username = (fbUser.email || '').split('@')[0];
      this.user.set({ id: fbUser.uid, username, name: fbUser.displayName || (username.startsWith('admin') ? 'أحمد الحديدي' : 'حساب العرض التجريبي'), role, password: '' });
      this.db.readOnly.set(role !== 'admin');
      await this.db.start(fbUser.uid);
      this.initializing.set(false);
    });
  }

  private async roleOf(uid: string): Promise<Role> {
    try {
      const snap = await getDoc(doc(firestore, `stores/${STORE_ID}`));
      const members = (snap.data()?.['members'] || {}) as Record<string, Role>;
      return members[uid] === 'admin' ? 'admin' : 'viewer';
    } catch {
      return 'viewer';
    }
  }

  async login(username: string, password: string): Promise<string> {
    const u = (username || '').trim().toLowerCase();
    if (!u || !password) return 'اكتب اسم المستخدم وكلمة المرور';
    try {
      await signInWithEmailAndPassword(auth, `${u}@${EMAIL_DOMAIN}`, password.trim());
      return '';
    } catch (e: any) {
      const code = e?.code || '';
      if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) {
        return 'اسم المستخدم أو كلمة المرور غير صحيحة';
      }
      if (code.includes('too-many-requests')) return 'محاولات كتير — استنى دقيقة وجرب تاني';
      if (code.includes('network')) return 'مشكلة في الاتصال — اتأكد من النت وجرب تاني';
      return 'مش قادر أدخلك دلوقتي (' + code + ')';
    }
  }

  async logout() {
    await signOut(auth);
  }
}
