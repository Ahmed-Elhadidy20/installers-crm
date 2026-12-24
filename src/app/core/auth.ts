import { Injectable, computed, inject, signal } from '@angular/core';
import {
  EmailAuthProvider, createUserWithEmailAndPassword, getAuth,
  onAuthStateChanged, reauthenticateWithCredential, sendPasswordResetEmail,
  signInWithEmailAndPassword, signOut, updatePassword,
} from 'firebase/auth';
import { deleteApp, initializeApp } from 'firebase/app';
import { doc, getDoc } from 'firebase/firestore';
import { AppUser, Role } from './models';
import { Db } from './db';
import { auth, EMAIL_DOMAIN, firebaseConfig, firestore, STORE_ID } from './firebase';
import { clearDemoSession, DEMO_ACTOR, isDemoSession, setDemoSession } from './demo';

@Injectable({ providedIn: 'root' })
export class Auth {
  private db = inject(Db);
  readonly user = signal<AppUser | null>(null);
  readonly isLoggedIn = computed(() => !!this.user());
  readonly isAdmin = computed(() => this.user()?.role === 'admin');
  readonly canWrite = computed(() => this.user()?.role === 'admin');
  /** A technician reads everything and edits only their own work on a project. */
  readonly isTech = computed(() => this.user()?.role === 'tech');
  readonly canEditWork = computed(() => this.canWrite() || this.isTech());
  readonly initializing = signal(true);

  constructor() {
    // وضع الديمو: جلسة محلية بصلاحية مدير، من غير أي حساب Firebase ومن غير أي قراءة من السيرفر.
    if (isDemoSession()) {
      this.enterDemo();
      return;
    }
    onAuthStateChanged(auth, async (fbUser) => {
      // جلسة الديمو مش بتتأثر بحالة Firebase: أي رد منها (حتى null) بيتجاهل.
      if (isDemoSession()) return;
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
      this.db.actor = fbUser.displayName || username;
      await this.db.start(fbUser.uid);
      this.initializing.set(false);
      // One snapshot a day, taken by whoever opens the system first, so a bad delete is
      // never the end of the story.
      if (role === 'admin') void this.db.autoBackup();
    });
  }

  /** بيدخل وضع الديمو فورًا من غير أي حساب Firebase (بيتنادى من راوت /demo أو من بداية التشغيل). */
  enterDemo() {
    if (!isDemoSession()) setDemoSession(true);
    this.user.set({ id: 'demo', username: 'demo', name: DEMO_ACTOR, role: 'admin', password: '' });
    this.db.demo = true;
    this.db.readOnly.set(false);
    this.db.actor = DEMO_ACTOR;
    void this.db.start('demo');
    this.initializing.set(false);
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
    if (isDemoSession()) return '';
    const raw = (username || '').trim().toLowerCase();
    if (!raw || !password) return 'اكتب اسم المستخدم وكلمة المرور';
    const u = raw.includes('@') ? raw : `${raw}@${EMAIL_DOMAIN}`;
    try {
      await signInWithEmailAndPassword(auth, u, password.trim());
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
    // الخروج من الديمو بيمسح جلسة الديمو ويرجّع لصفحة البيع.
    if (isDemoSession()) {
      clearDemoSession();
      window.location.hash = '#/welcome';
      window.location.reload();
      return;
    }
    await signOut(auth);
  }

  /**
   * Creates a login for a team member without any paid service: a second Firebase app
   * instance signs the new user up, so the admin's own session is untouched.
   */
  async createMember(email: string, password: string, name: string, role: Role): Promise<{ uid: string } | { error: string }> {
    if (isDemoSession()) return { error: 'إضافة أعضاء مش متاحة في الديمو' };
    const clean = (email || '').trim().toLowerCase();
    if (!clean.includes('@')) return { error: 'اكتب إيميل صحيح' };
    if ((password || '').length < 8) return { error: 'كلمة المرور المؤقتة لازم 8 حروف على الأقل' };
    const secondary = initializeApp(firebaseConfig, 'member-creator-' + Date.now());
    try {
      const secAuth = getAuth(secondary);
      const cred = await createUserWithEmailAndPassword(secAuth, clean, password);
      await signOut(secAuth);
      return { uid: cred.user.uid };
    } catch (e: any) {
      const code = String(e?.code || '');
      if (code.includes('email-already-in-use')) return { error: 'الإيميل ده معمول له حساب بالفعل' };
      if (code.includes('invalid-email')) return { error: 'الإيميل مش صحيح' };
      if (code.includes('weak-password')) return { error: 'كلمة المرور ضعيفة' };
      if (code.includes('operation-not-allowed')) return { error: 'تسجيل الدخول بالإيميل مش متفعل في Firebase' };
      return { error: 'مش قادر أعمل الحساب (' + code + ')' };
    } finally {
      await deleteApp(secondary).catch(() => undefined);
    }
  }

  async changeMyPassword(current: string, next: string): Promise<string> {
    if (isDemoSession()) return 'تغيير كلمة المرور مش متاح في الديمو';
    const u = auth.currentUser;
    if (!u || !u.email) return 'مش مسجل دخول';
    if ((next || '').length < 8) return 'كلمة المرور الجديدة لازم 8 حروف على الأقل';
    try {
      await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, current));
      await updatePassword(u, next);
      return '';
    } catch (e: any) {
      const code = String(e?.code || '');
      if (code.includes('wrong-password') || code.includes('invalid-credential')) return 'كلمة المرور الحالية غلط';
      return 'مش قادر أغيّر كلمة المرور (' + code + ')';
    }
  }

  async sendReset(email: string): Promise<string> {
    try {
      await sendPasswordResetEmail(auth, (email || '').trim().toLowerCase());
      return '';
    } catch (e: any) {
      return 'مش قادر أبعت لينك الاستعادة (' + String(e?.code || '') + ')';
    }
  }
}
