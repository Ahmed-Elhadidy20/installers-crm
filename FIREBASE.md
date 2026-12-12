# ربط Firebase — حالة الترحيل

- Project: `eh-installers` (Spark) — web app "installers-crm"
- Config في `src/app/core/firebase.ts`
- Auth: Email/Password مفعّل. الحسابان (اتأكدت منهم بـ REST):
  - admin@ehinstallers.app (كلمة المرور في الخزنة، مش في الريبو) → uid `IRKtQdh8PuUD94oqDlbhEUzGPhy1`
  - demo@ehinstallers.app / Demo2026! → uid `ALlupQAylENbsWTfCKVSnQS62oo2`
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
