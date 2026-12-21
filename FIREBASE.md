# ربط Firebase — حالة الترحيل

- Project: `eh-installers` (Spark) — web app "installers-crm"
- Config في `src/app/core/firebase.ts`
- Auth: Email/Password مفعّل. الحسابان (اتأكدت منهم بـ REST):
  - admin@ehinstallers.app (كلمة المرور في الخزنة، مش في الريبو) → uid `IRKtQdh8PuUD94oqDlbhEUzGPhy1`
  - admin2@ehinstallers.app (حساب أدمن تاني، كلمة المرور في الخزنة) → uid `wLprvPMZsHgfIuP2k7LzUDHe8xl2`
  - حساب عرض للقراءة فقط → uid `ALlupQAylENbsWTfCKVSnQS62oo2` (بيانات الدخول تُطلب من المالك)
- Firestore: قاعدة اسمها `default` (مش `(default)`) — الكود بيستخدم `getFirestore(app, 'default')`.
- **الواقف:** نشر قواعد الأمان. محرر القواعد في كونسول Google Cloud (Firestore → Security) بيرفض اللصق البرمجي (CodeMirror داخل iframe)، فلازم تنشر يدوي:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAdmin() {
      return request.auth != null && request.auth.uid == 'IRKtQdh8PuUD94oqDlbhEUzGPhy1';
    }
    function isMember(sid) {
      return request.auth != null && (
        isAdmin() ||
        request.auth.uid == 'ALlupQAylENbsWTfCKVSnQS62oo2' ||
        (exists(/databases/$(database)/documents/stores/$(sid)) &&
         get(/databases/$(database)/documents/stores/$(sid)).data.members[request.auth.uid] != null)
      );
    }
    match /stores/{sid} {
      allow read: if isMember(sid);
      allow write: if isAdmin();
    }
    match /stores/{sid}/{col}/{docId} {
      allow read: if isMember(sid);
      allow write: if isAdmin();
    }
  }
}
```

- بعد النشر: `npx ng build` ثم `npx wrangler pages deploy dist/installers-crm/browser --project-name installers-crm`.
- أول دخول لـ admin بيعمل seed كامل (~80 مستند) + مستند `stores/eh-installers` فيه `members`.
- البيانات: `stores/eh-installers/{clients,quotes,projects,invoices,payments,tickets,technicians}` + `meta/company` + `meta/staff`.
- **ملاحظة:** النسخة اللايف الحالية لسه بتشتغل على localStorage. متعملش deploy لنسخة Firebase قبل ما القواعد تتنشر.

## النشر بعد تفعيل القواعد (أمر واحد)

```bash
ADMIN_PASS_FILE=/tmp/admin-pass.txt \
CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... \
./scripts/seed-and-deploy.sh
```

السكربت بيعمل بالترتيب: seed للبيانات من `src/app/core/seed.ts` (نفس بيانات التطبيق، مستحيل تختلف) → يتأكد إن حساب الديمو بيقرأ (200) ومش بيكتب (403) → يبني وينشر على Cloudflare Pages. لو أي خطوة فشلت بيوقف ومش بينشر.

- `scripts/seed-firestore.mjs` — الـseed لوحده (فيه `--dry-run` بيتحقق من الحمولة من غير شبكة).
- `scripts/verify-live.mjs` — فحص الموقع اللايف: الديمو بيقرأ من غير أخطاء وبمنع الكتابة، والأدمن بيقرأ ويكتب (محتاج `npm i -D @playwright/test`).
- `firebase.json` + `firestore.rules` — نفس القواعد اللي منشورة، عشان أي تعديل مستقبلي يتم من الريبو.
