import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Auth } from '../core/auth';
import { Icon } from '../ui/icon';
import { TRIAL_DAYS, WHATSAPP_DISPLAY, waLink } from '../core/flags';

/**
 * صفحة البيع (اللاندينج): نقطة الدخول للنظام.
 * كل الأزرار بتوصل لثلاث حاجات بس: الديمو الكامل، طلب تجربة 14 يوم، أو واتساب.
 */
@Component({
  selector: 'app-welcome',
  imports: [Icon],
  template: `
    <div class="lp">
      <header class="lp-top">
        <div class="wrap">
          <a class="brand" href="#/welcome">
            <span class="logo">ح</span>
            <span class="brand-t">
              <b>الحديدي للأنظمة والتركيبات</b>
              <span>كاميرات مراقبة • تيار خفيف • سنترالات</span>
            </span>
          </a>
          <nav>
            <a href="#features">النظام بيعمل إيه</a>
            <a href="#screens">شاشات</a>
            <a href="#pricing">الأسعار</a>
            <a href="#faq">أسئلة</a>
          </nav>
          <div class="top-cta">
            <a class="btn btn-wa btn-sm" [href]="wa" target="_blank" rel="noopener"><app-icon name="phone" /> واتساب</a>
            <a class="btn btn-accent btn-sm" href="#/demo">جرّب الديمو</a>
          </div>
        </div>
      </header>

      <section class="hero">
        <div class="wrap hero-grid">
          <div class="hero-copy">
            <span class="eyebrow">نظام إدارة شركات التركيبات</span>
            <h1>من أول اتصال العميل لحد آخر تذكرة صيانة — في نظام واحد</h1>
            <p>
              عملاء، عروض أسعار ببنود وأسعار، جدول تركيب بالفنيين، فواتير ومدفوعات،
              ضمان وتذاكر صيانة، وتقارير بتقولك إيراد الشهر والمتأخرات ونسبة قبول العروض.
              عربي بالكامل، بيشتغل على الموبايل والكمبيوتر.
            </p>
            <div class="hero-actions">
              <a class="btn btn-accent btn-lg" href="#/demo">جرّب الديمو كامل — من غير تسجيل</a>
              <a class="btn btn-ghost btn-lg" [href]="waTrial" target="_blank" rel="noopener">ابدأ تجربة {{ days }} يوم</a>
            </div>
            <ul class="hero-stats">
              <li><b>9</b><span>شاشات في النظام</span></li>
              <li><b>PDF</b><span>عرض سعر وفواتير جاهزة للعميل</span></li>
              <li><b>{{ days }}</b><span>يوم تجربة كاملة</span></li>
            </ul>
          </div>
          <figure class="hero-shot">
            <img src="img/landing/dashboard.jpg" alt="لوحة تحكم نظام شركات التركيبات: مشاريع الشهر والإيراد والمتأخرات وجدول التركيب" />
          </figure>
        </div>
      </section>

      <section class="section" id="before-after">
        <div class="wrap">
          <header class="sec-head">
            <span class="eyebrow">ليه النظام ده</span>
            <h2>شركة التركيبات بتضيع فلوسها فين؟</h2>
            <p>مش في الشغل نفسه — في المتابعة. عرض اتبعت ومحدش افتكر يتابعه، تركيب اتنسي، عميل دفع ومفيش سجل.</p>
          </header>
          <div class="ba">
            <article class="ba-card ba-before">
              <h3>من غير النظام</h3>
              <ul>
                <li>عروض الأسعار في واتساب وإكسل، ومحدش عارف مين استلم ومين لأ</li>
                <li>جدول التركيب في دماغك أو ورقة في الجيب</li>
                <li>«هو العميل ده دفع كام؟» تفتح دفاتر وتتصل بالمحاسب</li>
                <li>الضمان بيخلص ومحدش بيعرف غير لما الجهاز يبوظ</li>
                <li>آخر الشهر مش عارف كسبت كام ولا مين لسه عليه فلوس</li>
              </ul>
            </article>
            <article class="ba-card ba-after">
              <h3>بالنظام</h3>
              <ul>
                <li>كل عرض برقم وحالة: مسودة، مُرسل، مقبول، مرفوض</li>
                <li>العرض المقبول بيتحوّل مشروع بضغطة، وبيتجدول بفني وتاريخ</li>
                <li>كل فاتورة ودفعة مسجلة، والمتبقي على كل مشروع ظاهر قدامك</li>
                <li>تنبيه للضمانات اللي قربت تخلص قبلها بـ60 يوم</li>
                <li>تقارير جاهزة: إيراد الشهر، المتأخرات، نسبة قبول العروض</li>
              </ul>
            </article>
          </div>
        </div>
      </section>

      <section class="section alt" id="features">
        <div class="wrap">
          <header class="sec-head">
            <span class="eyebrow">النظام بيعمل إيه</span>
            <h2>كل حاجة شركة التركيبات محتاجاها، من غير إكسل ولا دفاتر</h2>
            <p>الأجزاء شغالة مع بعض: كل عرض بيتحوّل لمشروع، وكل مشروع ليه تركيب وفاتورة وضمان.</p>
          </header>
          <div class="cards">
            @for (f of features; track f.title) {
              <article class="fcard">
                <span class="ficon"><app-icon [name]="f.icon" /></span>
                <h3>{{ f.title }}</h3>
                <p>{{ f.text }}</p>
              </article>
            }
          </div>
        </div>
      </section>

      <section class="flow">
        <div class="wrap">
          <ol class="steps">
            @for (s of steps; track s) {
              <li><span>{{ $index + 1 }}</span>{{ s }}</li>
            }
          </ol>
        </div>
      </section>

      <section class="section video-sec" id="video">
        <div class="wrap">
          <header class="sec-head">
            <span class="eyebrow">النظام في ٤٥ ثانية</span>
            <h2>شوف النظام شغال قبل ما تكلّمنا</h2>
            <p>جولة سريعة على الشاشات الأساسية: من لوحة التحكم لحد الضمان والتقارير.</p>
          </header>
          <figure class="player">
            <video controls preload="metadata" playsinline poster="img/landing/dashboard.jpg">
              <source src="video/installers-demo.mp4" type="video/mp4" />
              متصفحك مش بيدعم الفيديو — تقدر تشوف اللقطات تحت.
            </video>
          </figure>
        </div>
      </section>

      <section class="section" id="screens">
        <div class="wrap">
          <header class="sec-head">
            <span class="eyebrow">شاشات من النظام</span>
            <h2>شوف النظام شغال ببيانات حقيقية</h2>
            <p>اللقطات دي من نسخة الديمو نفسها اللي هتفتحها تحت — نفس الشاشات اللي هتشتغل عليها.</p>
          </header>
          <div class="shots">
            @for (s of shots; track s.src) {
              <figure>
                <img [src]="s.src" [alt]="s.alt" loading="lazy" />
                <figcaption>{{ s.cap }}</figcaption>
              </figure>
            }
          </div>
        </div>
      </section>

      <section class="section demo" id="demo">
        <div class="wrap demo-grid">
          <div>
            <span class="eyebrow">جرّب الديمو</span>
            <h2>افتح النظام كامل في ثانية — من غير تسجيل</h2>
            <p>
              الديمو بيفتح بصلاحية مدير: تضيف عميل، تعمل عرض سعر وتطبعه، تحوّله مشروع،
              تسجّل تركيب ودفعة، وتشوف التقارير بتتحدّث. مفيش أي بيانات بتتسجّل، وكل حاجة
              بتتمسح أول ما تقفل الصفحة.
            </p>
            <ul class="demo-list">
              <li><app-icon name="check" /> بيانات شركة تركيب كاملة: عملاء، عروض، مشاريع، فواتير، ضمان</li>
              <li><app-icon name="check" /> 9 شاشات + طباعة عرض سعر وفاتورة A4</li>
              <li><app-icon name="check" /> شغال على الموبايل بنفس الشاشات</li>
              <li><app-icon name="check" /> من غير إيميل ولا كلمة مرور — تدوس وتدخل</li>
            </ul>
            <a class="btn btn-accent btn-lg" href="#/demo">افتح الديمو دلوقتي</a>
          </div>
          <div class="demo-card">
            <div class="demo-card-top">
              <span class="dot"></span>
              <b>وضع تجريبي (ديمو)</b>
            </div>
            <div class="demo-card-body">
              <div class="dc-row"><app-icon name="home" /> لوحة التحكم: مشاريع الشهر والإيراد والمتأخرات</div>
              <div class="dc-row"><app-icon name="file" /> عرض سعر ببنود وخصم وطباعة PDF</div>
              <div class="dc-row"><app-icon name="calendar" /> جدول التركيب: مين رايح فين بكرة</div>
              <div class="dc-row"><app-icon name="receipt" /> فاتورة ودفعة والمتبقي على العميل</div>
              <div class="dc-row"><app-icon name="chart" /> تقارير الشهر ونسبة قبول العروض</div>
            </div>
            <div class="demo-card-foot">كل اللي بتعمله في الديمو بيتشال أول ما تقفل الصفحة</div>
          </div>
        </div>
      </section>

      <section class="section trial" id="trial">
        <div class="wrap">
          <header class="sec-head">
            <span class="eyebrow">تجربة {{ days }} يوم</span>
            <h2>جرّبه على شغلك إنت، مش على بيانات وهمية</h2>
            <p>
              بنفتحلك نسخة من النظام على مشروعك إنت، ببياناتك أو ببيانات تجريبية تمسحها.
              العدّاد بيبدأ من أول مرة تدخل — مش من يوم ما تطلب.
            </p>
          </header>
          <div class="trial-grid">
            <article class="t-step">
              <span class="t-num">1</span>
              <h3>كلّمنا واتساب</h3>
              <p>ابعتلنا اسم الشركة وعدد الفنيين، ونديك حساب المدير على طول.</p>
            </article>
            <article class="t-step">
              <span class="t-num">2</span>
              <h3>تدخل أول مرة</h3>
              <p>من أول دخول، التجربة {{ days }} يوم بتبدأ لوحدها — كل الشاشات مفتوحة بصلاحية مدير.</p>
            </article>
            <article class="t-step">
              <span class="t-num">3</span>
              <h3>تقرر بعد ما تجرّب</h3>
              <p>لو عايز تكمّل، نفس الحساب ونفس البيانات بتفضل. لو مش عايز، بناخد نسخة من بياناتك.</p>
            </article>
          </div>
          <div class="trial-cta">
            <a class="btn btn-wa btn-lg" [href]="waTrial" target="_blank" rel="noopener"><app-icon name="phone" /> اطلب تجربة {{ days }} يوم</a>
            <a class="btn btn-ghost-dark btn-lg" href="#/demo">أو جرّب الديمو الأول</a>
          </div>
        </div>
      </section>

      <section class="section alt" id="pricing">
        <div class="wrap">
          <header class="sec-head">
            <span class="eyebrow">الأسعار</span>
            <h2>أسعار واضحة، مرة واحدة</h2>
            <p>الأسعار قابلة للتعديل حسب حجم الشركة وعدد المستخدمين — التنصيب والتدريب داخل السعر.</p>
          </header>
          <div class="plans">
            @for (p of plans; track p.name) {
              <article class="plan" [class.plan-hot]="p.hot">
                @if (p.hot) { <span class="tag">الأكثر طلبًا</span> }
                <h3>{{ p.name }}</h3>
                <div class="price">{{ p.price }} <small>ج.م</small></div>
                <p class="plan-note">{{ p.note }}</p>
                <ul>
                  @for (line of p.lines; track line) { <li><app-icon name="check" /> {{ line }}</li> }
                </ul>
                <a class="btn" [class.btn-accent]="p.hot" [href]="waFor(p.name)" target="_blank" rel="noopener">اطلبه واتساب</a>
              </article>
            }
          </div>
          <p class="plan-foot">اشتراك متابعة شهري اختياري: ٣٠٠ ج.م/شهر (تحديثات ودعم ونسخ احتياطي).</p>
        </div>
      </section>

      <section class="section" id="faq">
        <div class="wrap">
          <header class="sec-head">
            <span class="eyebrow">أسئلة شائعة</span>
            <h2>قبل ما تسأل</h2>
          </header>
          <div class="faq">
            @for (f of faq; track f.q) {
              <details>
                <summary>{{ f.q }}</summary>
                <p>{{ f.a }}</p>
              </details>
            }
          </div>
        </div>
      </section>

      <section class="band">
        <div class="wrap">
          <h2>عايز النظام ده لشركتك؟</h2>
          <p>ابعتلنا عدد الفنيين والمستخدمين، ونجهزهولك على بياناتك — أو ابدأ بتجربة {{ days }} يوم.</p>
          <div class="band-actions">
            <a class="btn btn-dark btn-lg" [href]="waTrial" target="_blank" rel="noopener"><app-icon name="phone" /> {{ phone }}</a>
            <a class="btn btn-ghost btn-lg" href="#/demo">جرّب الديمو</a>
          </div>
        </div>
      </section>

      <footer class="lp-foot">
        <div class="wrap">
          <span>© 2026 الحديدي للأنظمة والتركيبات — بلقاس، الدقهلية</span>
          <span>كاميرات مراقبة • تيار خفيف • سنترالات</span>
        </div>
      </footer>

      <div class="sticky-cta">
        <a class="btn btn-accent" href="#/demo">جرّب الديمو</a>
        <a class="btn btn-wa" [href]="waTrial" target="_blank" rel="noopener">تجربة {{ days }} يوم</a>
      </div>
    </div>
  `,
  styles: [
    `
      .lp { background: var(--bg); }
      .wrap { width: min(1140px, 100% - 32px); margin-inline: auto; }
      .eyebrow { display: inline-block; color: #b45309; background: var(--accent-soft); border-radius: 999px; padding: 4px 12px; font-size: 12px; font-weight: 700; margin-bottom: 12px; }

      .lp-top { background: #0b1220; color: #e2e8f0; position: sticky; top: 0; z-index: 30; }
      .lp-top .wrap { display: flex; align-items: center; gap: 14px; padding: 10px 0; }
      .brand { display: flex; align-items: center; gap: 10px; min-width: 0; color: inherit; text-decoration: none; }
      .brand .logo { width: 38px; height: 38px; border-radius: 11px; background: var(--accent); color: #201400; display: grid; place-items: center; font-weight: 800; flex: none; }
      .brand-t b { display: block; font-size: 14px; }
      .brand-t span { display: block; font-size: 11px; color: #94a3b8; }
      .lp-top nav { display: none; gap: 18px; font-size: 13.5px; color: #cbd5e1; margin-inline-start: auto; }
      .lp-top nav a:hover { color: #fff; }
      .top-cta { display: flex; gap: 8px; margin-inline-start: auto; }
      @media (min-width: 900px) { .lp-top nav { display: flex; } .top-cta { margin-inline-start: 0; } }

      .hero { background: radial-gradient(120% 90% at 80% 0%, #1e293b 0%, #0b1220 55%, #0b1220 100%); color: #e2e8f0; padding: 34px 0 40px; }
      .hero-grid { display: grid; gap: 24px; }
      .hero h1 { font-size: clamp(24px, 6vw, 40px); line-height: 1.25; margin-bottom: 12px; color: #fff; }
      .hero p { color: #b6c2d4; font-size: 15px; max-width: 46ch; }
      .hero-actions { display: flex; flex-wrap: wrap; gap: 10px; margin: 20px 0 18px; }
      .hero-stats { list-style: none; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin: 0; padding: 0; }
      .hero-stats li { background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.09); border-radius: 14px; padding: 10px 12px; }
      .hero-stats b { display: block; font-size: 19px; color: var(--accent); }
      .hero-stats span { font-size: 11.5px; color: #b6c2d4; }
      .hero-shot { margin: 0; border-radius: 18px; overflow: hidden; box-shadow: 0 40px 80px -40px rgba(0,0,0,.9); border: 1px solid rgba(255,255,255,.12); }
      .hero-shot img { display: block; width: 100%; }
      @media (min-width: 900px) { .hero { padding: 56px 0 64px; } .hero-grid { grid-template-columns: 1.05fr .95fr; align-items: center; gap: 40px; } }

      .section { padding: 44px 0; scroll-margin-top: 78px; }
      section[id] { scroll-margin-top: 78px; }
      .section.alt { background: #fff; border-block: 1px solid var(--line); }
      .sec-head { max-width: 660px; margin-bottom: 26px; }
      .sec-head h2 { font-size: clamp(20px, 4.6vw, 28px); margin-bottom: 8px; }
      .sec-head p { color: var(--muted); }

      .ba { display: grid; gap: 14px; }
      .ba-card { border-radius: 18px; padding: 20px; border: 1px solid var(--line); background: #fff; box-shadow: var(--shadow); }
      .ba-card h3 { font-size: 16px; margin-bottom: 12px; }
      .ba-card ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 9px; font-size: 13.5px; color: #334155; }
      .ba-card li { padding-inline-start: 22px; position: relative; }
      .ba-card li::before { content: '•'; position: absolute; inset-inline-start: 6px; font-weight: 800; }
      .ba-before { background: #fff; }
      .ba-before h3 { color: var(--danger); }
      .ba-before li::before { color: var(--danger); }
      .ba-after { border-color: #bfe6cd; }
      .ba-after h3 { color: #15803d; }
      .ba-after li::before { content: '✓'; color: var(--success); }
      @media (min-width: 800px) { .ba { grid-template-columns: repeat(2, minmax(0, 1fr)); } }

      .cards { display: grid; gap: 12px; }
      .fcard { background: #fff; border: 1px solid var(--line); border-radius: var(--radius); padding: 18px; box-shadow: var(--shadow); }
      .fcard h3 { font-size: 15.5px; margin-bottom: 6px; }
      .fcard p { color: var(--muted); font-size: 13.5px; }
      .ficon { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 12px; background: var(--accent-soft); color: #b45309; margin-bottom: 12px; }
      @media (min-width: 700px) { .cards { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
      @media (min-width: 1000px) { .cards { grid-template-columns: repeat(4, minmax(0, 1fr)); } }

      .flow { background: #0b1220; padding: 22px 0; }
      .steps { list-style: none; display: flex; flex-wrap: wrap; gap: 10px 8px; margin: 0; padding: 0; }
      .steps li { display: flex; align-items: center; gap: 8px; color: #e2e8f0; font-size: 13.5px; background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.09); border-radius: 999px; padding: 7px 14px; }
      .steps li span { width: 20px; height: 20px; border-radius: 50%; background: var(--accent); color: #201400; display: grid; place-items: center; font-size: 11px; font-weight: 800; }

      .player { margin: 0; border-radius: 18px; overflow: hidden; border: 1px solid var(--line); box-shadow: var(--shadow); background: #0b1220; }
      .player video { display: block; width: 100%; height: auto; }
      .video-sec { padding-top: 8px; }

      .shots { display: grid; gap: 14px; }
      .shots figure { margin: 0; background: #fff; border: 1px solid var(--line); border-radius: 16px; overflow: hidden; box-shadow: var(--shadow); }
      .shots img { display: block; width: 100%; }
      .shots figcaption { padding: 10px 14px; font-size: 13px; color: var(--muted); }
      @media (min-width: 800px) { .shots { grid-template-columns: repeat(2, minmax(0, 1fr)); } }

      .demo { background: #fff; border-block: 1px solid var(--line); }
      .demo-grid { display: grid; gap: 24px; align-items: center; }
      .demo h2 { font-size: clamp(20px, 4.6vw, 26px); margin-bottom: 8px; }
      .demo p { color: var(--muted); margin-bottom: 14px; }
      .demo-list { list-style: none; display: grid; gap: 9px; margin: 0 0 18px; padding: 0; font-size: 13.5px; }
      .demo-list li { display: flex; gap: 8px; align-items: flex-start; }
      .demo-list app-icon { color: var(--success); flex: none; margin-top: 3px; }
      .demo-card { background: #0b1220; border-radius: 18px; overflow: hidden; color: #e2e8f0; box-shadow: var(--shadow); }
      .demo-card-top { display: flex; align-items: center; gap: 8px; padding: 10px 14px; background: #111c31; border-bottom: 1px solid rgba(255,255,255,.08); font-size: 12.5px; }
      .demo-card-top .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--accent); }
      .demo-card-body { display: grid; gap: 10px; padding: 16px; font-size: 13px; color: #cbd5e1; }
      .dc-row { display: flex; align-items: center; gap: 9px; background: rgba(255,255,255,.05); border: 1px solid rgba(255,255,255,.08); border-radius: 10px; padding: 9px 11px; }
      .dc-row app-icon { color: var(--accent); flex: none; }
      .demo-card-foot { padding: 10px 14px; font-size: 11.5px; color: #94a3b8; border-top: 1px solid rgba(255,255,255,.08); }
      @media (min-width: 900px) { .demo-grid { grid-template-columns: 1fr 420px; } }

      .trial { background: #0b1220; color: #e2e8f0; }
      .trial .eyebrow { background: rgba(245,158,11,.15); color: #fbbf24; }
      .trial .sec-head h2 { color: #fff; }
      .trial .sec-head p { color: #b6c2d4; }
      .trial-grid { display: grid; gap: 12px; }
      .t-step { background: rgba(255,255,255,.05); border: 1px solid rgba(255,255,255,.1); border-radius: 16px; padding: 18px; }
      .t-step h3 { font-size: 15.5px; margin: 8px 0 6px; color: #fff; }
      .t-step p { font-size: 13.5px; color: #b6c2d4; }
      .t-num { width: 30px; height: 30px; border-radius: 50%; background: var(--accent); color: #201400; display: grid; place-items: center; font-weight: 800; font-size: 14px; }
      .trial-cta { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 22px; }
      @media (min-width: 800px) { .trial-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }

      .plans { display: grid; gap: 14px; }
      .plan { position: relative; background: #fff; border: 1px solid var(--line); border-radius: 18px; padding: 20px; box-shadow: var(--shadow); display: flex; flex-direction: column; }
      .plan-hot { border-color: #f0b429; box-shadow: 0 20px 50px -28px rgba(245,158,11,.9); }
      .tag { position: absolute; inset-inline-start: 18px; top: -11px; background: var(--accent); color: #201400; font-size: 11.5px; font-weight: 800; border-radius: 999px; padding: 3px 10px; }
      .plan h3 { font-size: 16px; }
      .price { font-size: 26px; font-weight: 800; margin: 6px 0 4px; }
      .price small { font-size: 13px; font-weight: 600; color: var(--muted); }
      .plan-note { color: var(--muted); font-size: 12.5px; margin-bottom: 12px; }
      .plan ul { list-style: none; display: grid; gap: 8px; margin: 0 0 18px; padding: 0; font-size: 13.5px; }
      .plan li { display: flex; gap: 8px; align-items: flex-start; }
      .plan li app-icon { color: var(--success); flex: none; margin-top: 3px; }
      .plan .btn { margin-top: auto; width: 100%; }
      .plan-foot { text-align: center; color: var(--muted); font-size: 13px; margin-top: 16px; }
      @media (min-width: 800px) { .plans { grid-template-columns: repeat(3, minmax(0, 1fr)); } }

      .faq { display: grid; gap: 10px; max-width: 820px; }
      .faq details { background: #fff; border: 1px solid var(--line); border-radius: 14px; padding: 14px 16px; box-shadow: var(--shadow); }
      .faq summary { cursor: pointer; font-weight: 700; font-size: 14.5px; }
      .faq p { color: var(--muted); font-size: 13.5px; margin-top: 8px; line-height: 1.8; }

      .band { background: linear-gradient(120deg, #0b1220, #1e293b); color: #fff; padding: 40px 0; text-align: center; }
      .band h2 { font-size: clamp(20px, 4.6vw, 26px); margin-bottom: 6px; }
      .band p { color: #b6c2d4; margin-bottom: 18px; }
      .band-actions { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; }

      .lp-foot { background: #0b1220; color: #94a3b8; padding: 18px 0; font-size: 12.5px; border-top: 1px solid rgba(255,255,255,.08); }
      .lp-foot .wrap { display: flex; flex-wrap: wrap; gap: 6px 18px; justify-content: space-between; }

      .sticky-cta { position: fixed; inset-inline: 0; bottom: 0; z-index: 40; display: flex; gap: 8px; padding: 10px 12px; background: rgba(11,18,32,.96); border-top: 1px solid rgba(255,255,255,.1); backdrop-filter: blur(6px); }
      .sticky-cta .btn { flex: 1; justify-content: center; padding: 11px 14px; font-size: 14px; }
      @media (min-width: 900px) { .sticky-cta { display: none; } }
      @media (max-width: 899px) { .lp-foot { padding-bottom: 74px; } }

      .btn-lg { padding: 12px 20px; font-size: 15px; }
      .btn-sm { padding: 7px 12px; font-size: 13px; }
      .btn-accent { background: var(--accent); color: #201400; border: 1px solid #e79a06; font-weight: 700; }
      .btn-accent:hover { filter: brightness(1.04); }
      .btn-ghost { background: rgba(255,255,255,.08); color: #fff; border: 1px solid rgba(255,255,255,.18); }
      .btn-ghost-dark { background: transparent; color: #e2e8f0; border: 1px solid rgba(255,255,255,.25); }
      .btn-wa { background: #25d366; color: #04240f; border: 1px solid #1fb457; font-weight: 700; }
      .btn-dark { background: var(--accent); color: #201400; border: 1px solid #e79a06; font-weight: 700; }
      .lp .btn { display: inline-flex; align-items: center; gap: 7px; justify-content: center; text-decoration: none; }
    `,
  ],
})
export class WelcomePage {
  private auth = inject(Auth);
  private router = inject(Router);

  readonly phone = WHATSAPP_DISPLAY;
  readonly days = TRIAL_DAYS;
  private readonly waBase = 'https://wa.me/201000412617';
  readonly wa = `${this.waBase}?text=${encodeURIComponent('السلام عليكم، عايز أعرف أكتر عن نظام إدارة شركات التركيبات')}`;
  readonly waTrial = waLink(`مرحبًا أحمد، عايز أبدأ تجربة ${TRIAL_DAYS} يوم لنظام شركات التركيبات. اسم الشركة: … وعدد الفنيين: …`);

  constructor() {
    // اللي داخل بالفعل مش محتاج صفحة البيع
    if (this.auth.isLoggedIn()) void this.router.navigate(['/dashboard']);
  }

  waFor(plan: string) {
    return `${this.waBase}?text=${encodeURIComponent(`السلام عليكم، مهتم بباقة «${plan}» لنظام شركات التركيبات`)}`;
  }

  readonly features = [
    { icon: 'users', title: 'العملاء', text: 'اسم وتليفون وعنوان ومصدر العميل وملاحظات، وكل عروضه ومشاريعه وإجمالي تعامله والمتبقي في صفحة واحدة.' },
    { icon: 'file', title: 'عروض الأسعار', text: 'بنود (كاميرا، DVR، كابل، تركيب) بالكمية والسعر، خصم وإجمالي، طباعة A4 أو PDF، وحالة: مسودة / مُرسل / مقبول / مرفوض.' },
    { icon: 'wrench', title: 'المشاريع والتحويل', text: 'العرض المقبول بيتحوّل مشروع بضغطة، وقيمة العقد بتتاخد من العرض — مفيش إعادة إدخال.' },
    { icon: 'calendar', title: 'جدول التركيب', text: 'كل تركيب بتاريخه وفنيه وحالته وملاحظات الموقع، مرتب حسب اليوم — تعرف مين رايح فين بكرة.' },
    { icon: 'receipt', title: 'الفواتير والمدفوعات', text: 'فاتورة لكل مشروع ودفعات مسجلة (كاش / تحويل / محفظة)، والمتبقي على كل مشروع ظاهر قدامك.' },
    { icon: 'shield', title: 'الضمان والصيانة', text: 'مدة الضمان محسوبة من تاريخ التركيب، وتنبيه قبل ما ينتهي بـ60 يوم، مع تذاكر صيانة مفتوحة ومقفولة.' },
    { icon: 'chart', title: 'التقارير', text: 'إيراد الشهر، مشاريع الشهر وقيمتها، المتأخرات، نسبة قبول العروض، إيراد آخر 6 شهور، وأكبر العملاء — وتصدير CSV.' },
    { icon: 'settings', title: 'الإعدادات والصلاحيات', text: 'بيانات الشركة على الطباعة، الفنيين، حسابات الفريق بصلاحيات، ونسخ احتياطية واسترجاع بضغطة.' },
  ];

  readonly steps = ['عرض سعر', 'العميل يوافق', 'يتحوّل مشروع', 'تركيب وجدولة', 'فاتورة ودفعات', 'ضمان ومتابعة'];

  readonly shots = [
    { src: 'img/landing/quotes.jpg', alt: 'شاشة عروض الأسعار بالبنود والحالة والإجمالي', cap: 'عروض الأسعار: بنود وأسعار وحالة كل عرض' },
    { src: 'img/landing/schedule.jpg', alt: 'جدول التركيب مرتب حسب اليوم والفني', cap: 'جدول التركيب: مين رايح فين وامتى' },
    { src: 'img/landing/invoices.jpg', alt: 'الفواتير والمدفوعات والمتبقي', cap: 'الفواتير والمدفوعات: المدفوع والمتبقي' },
    { src: 'img/landing/warranty.jpg', alt: 'الضمان وتذاكر الصيانة', cap: 'الضمان والصيانة: قبل ما ينتهي بـ60 يوم' },
    { src: 'img/landing/reports.jpg', alt: 'تقارير الإيراد والمتأخرات ونسبة قبول العروض', cap: 'التقارير: إيراد الشهر والمتأخرات ونسبة القبول' },
    { src: 'img/landing/clients.jpg', alt: 'قائمة العملاء وإجمالي التعامل', cap: 'العملاء: كل عميل وتعامله والمتبقي عليه' },
  ];

  readonly plans = [
    {
      name: 'الأساسية',
      price: '٤٥٠٠',
      note: 'لشركة صغيرة أو فرد بدأ دلوقتي',
      hot: false,
      lines: ['عملاء وعروض أسعار ببنود وطباعة PDF', 'تحويل العرض المقبول لمشروع', 'فواتير ومدفوعات وتقارير أساسية', 'مستخدم واحد + تدريب أونلاين'],
    },
    {
      name: 'الاحترافية',
      price: '٧٥٠٠',
      note: 'الأكثر مناسبة لشركة فيها فنيين',
      hot: true,
      lines: ['كل حاجة في الأساسية', 'جدول تركيب بالفنيين والحالات', 'ضمان وتذاكر صيانة وتنبيه الانتهاء', 'تقارير كاملة + نسخة احتياطية', 'تدريب الفريق + متابعة أول شهر'],
    },
    {
      name: 'المتعددة',
      price: '١٢٠٠٠',
      note: 'لفروع أو فريق كبير',
      hot: false,
      lines: ['كل حاجة في الاحترافية', 'مستخدمين متعددين بصلاحيات', 'فروع أو شركات منفصلة (عزل بيانات)', 'دعم 3 شهور + تعديلات مخصصة'],
    },
  ];

  readonly faq = [
    { q: 'النظام شغال على الموبايل؟', a: 'أيوه. نفس الشاشات على الموبايل والتابلت والكمبيوتر، والأزرار الأساسية تحت في متناول الإيد. عرض السعر والفواتير بتتطبع من الموبايل كمان.' },
    { q: 'محتاج نت في المكتب على طول؟', a: 'النظام بيشتغل على النت، والتغييرات بتتحفظ على الجهاز الأول وبتتزامن أول ما الاتصال يرجع — يعني انقطاع النت مش بيوقف الشغل.' },
    { q: 'التجربة ١٤ يوم بتبدأ إمتى؟', a: 'من أول مرة تدخل فيها على حسابك، مش من يوم ما تطلبه. لو استلمت الحساب وفتحته بعد أسبوع، العدّاد يبدأ من أول دخول فعلي.' },
    { q: 'بياناتي بتروح فين؟', a: 'على مشروع Firebase خاص بشركتك إنت، ومفيش أي شركة تانية بتشوفها. النسخ الاحتياطية جوه النظام نفسه، وتقدر تنزّل نسخة JSON في أي وقت.' },
    { q: 'أقدر أضيف فنيين بحسابات؟', a: 'أيوه. المدير بيضيف حسابات بصلاحيات: مدير، فني، أو عرض فقط. الفني بيشوف كل حاجة ويعدّل حالة المشروع وملاحظات الموقع وتذاكر الصيانة بس.' },
    { q: 'ينفع أنقل بياناتي القديمة؟', a: 'قائمة العملاء بتستورد من ملف Excel/CSV. وباقي البيانات (عروض، مشاريع، فواتير) بنساعدك في نقلها وقت التنصيب.' },
    { q: 'الطباعة محتاجة طابعة معينة؟', a: 'لأ. عرض السعر والفاتورة بيتطبعوا A4 من أي طابعة أو بيتحفظوا PDF من المتصفح، وبيتبعتوا للعميل على واتساب.' },
    { q: 'بعد التجربة لو مش عايز تكمّل؟', a: 'بنبعتلك نسخة كاملة من بياناتك وبنسيبها معاك. مفيش أي حاجة بتتحبس.' },
  ];
}
