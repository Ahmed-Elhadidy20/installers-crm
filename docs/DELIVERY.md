# تسليم النظام لعميل حقيقي

كل عميل بياخد مشروعه وموقعه لوحده. مفيش حاجة مشتركة بين عميلين، ومفيش خدمة مدفوعة في أي خطوة.

## 1. مشروع Firebase جديد (مجاني)
1. console.firebase.google.com -> Add project -> اسم المشروع (مثال: eh-installers-<اسم العميل>) -> اقفل Analytics.
2. Build -> Firestore Database -> Create database -> Production mode -> نفس المنطقة.
3. Build -> Authentication -> Get started -> Sign-in method -> Email/Password -> Enable.
4. Authentication -> Users -> Add user: ايميل المدير وكلمة مرور قوية. ده أول حساب أدمن للعميل، وخد الـUID من القائمة.

## 2. القواعد
Project settings -> Your apps -> Web app -> سجّل التطبيق -> انسخ firebaseConfig.
Firestore -> Rules -> الصق محتوى firestore.rules من الريبو -> Publish.
القواعد دي مش فيها أي UID مكتوب بالإيد: الصلاحية بتيجي من خريطة members جوه مستند الشركة.

## 3. أول مستند للشركة
Firestore -> Data -> Start collection: stores -> Document ID: نفس قيمة STORE_ID في الكود.
أضف حقل members (map) فيه: UID المدير = admin.
وبعدها شغّل التطبيق مرة واحدة بالمدير عشان ينشئ بقية المستندات، أو شغّل node scripts/seed-firestore.mjs لو عايز بيانات تجريبية.

## 4. الكود والنشر
1. src/app/core/firebase.ts: بدّل firebaseConfig و STORE_ID.
2. npx ng build
3. npx wrangler pages deploy dist/installers-crm/browser --project-name <اسم-مشروع-العميل> --branch main

## 5. الاختبار قبل التسليم
ADMIN_USER=<اسم> ADMIN_PASS_FILE=<ملف> ثم node scripts/verify-live.mjs
وبعده اختبار يدوي: تسجيل دخول، إضافة عميل، عرض سعر، طباعة، فاتورة، دفعة.

## 6. شيل حساب الديمو (إلزامي قبل التسليم)
- Firebase -> Authentication -> Users -> امسح demo@... (لو موجود).
- Firestore -> stores/<STORE_ID> -> حقل members -> امسح مفتاح حساب الديمو.
- صفحة الهبوط فيها بيانات دخول الديمو: شيلها من src/app/pages/landing.ts في نسخة العميل.
- DEMO_UID في src/app/core/firebase.ts مش مستخدم في القواعد خلاص، لكن سيبها متطابقة لو هتستخدم seed-firestore.mjs.

## 7. اللي بيتسلم مع العميل
- لينك الموقع، وايميل المدير وكلمة مرور مؤقتة (يتغيرها من الإعدادات).
- نسخة احتياطية JSON (الإعدادات -> نسخة احتياطية) قبل أي تجربة كبيرة.
