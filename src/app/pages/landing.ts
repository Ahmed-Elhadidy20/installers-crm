import { Component } from '@angular/core';
import { Icon } from '../ui/icon';
import { LoginPage } from './login';

@Component({
  selector: 'app-landing',
  imports: [Icon, LoginPage],
  template: `
    <div class="lp">
      <header class="lp-top">
        <div class="wrap">
          <div class="brand">
            <span class="logo">ح</span>
            <div>
              <b>الحديدي للأنظمة والتركيبات</b>
              <span>كاميرات مراقبة • تيار خفيف • سنترالات</span>
            </div>
          </div>
          <nav>
            <a href="#features">النظام بيعمل إيه</a>
            <a href="#video">فيديو</a>
            <a href="#screens">شاشات</a>
            <a href="#pricing">الأسعار</a>
          </nav>
          <div class="top-cta">
            <a class="btn btn-wa" [href]="wa" target="_blank" rel="noopener"><app-icon name="phone" /> واتساب</a>
            <a class="btn btn-accent" href="#demo">جرّب الديمو</a>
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
              <a class="btn btn-accent btn-lg" href="#demo">جرّب الديمو مجانًا</a>
              <a class="btn btn-ghost btn-lg" [href]="wa" target="_blank" rel="noopener"><app-icon name="phone" /> كلّمنا واتساب</a>
            </div>
            <ul class="hero-stats">
              <li><b>9</b><span>شاشات في النظام</span></li>
              <li><b>PDF</b><span>عرض سعر وفواتير جاهزة للعميل</span></li>
              <li><b>RTL</b><span>عربي بالكامل على الموبايل</span></li>
            </ul>
          </div>
          <figure class="hero-shot">
            <img src="img/landing/dashboard.jpg" alt="لوحة تحكم نظام شركات التركيبات: مشاريع الشهر والإيراد والمتأخرات وجدول التركيب" />
          </figure>
        </div>
      </section>

      <section class="section" id="features">
        <div class="wrap">
          <header class="sec-head">
            <span class="eyebrow">النظام بيعمل إيه</span>
            <h2>كل حاجة شركة التركيبات محتاجاها، من غير إكسل ولا دفاتر</h2>
            <p>ست أجزاء شغالين مع بعض: كل عرض بيتحوّل لمشروع، وكل مشروع ليه تركيب وفاتورة وضمان.</p>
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

      <section class="section alt" id="screens">
        <div class="wrap">
          <header class="sec-head">
            <span class="eyebrow">شاشات من النظام</span>
            <h2>شوف النظام شغال ببيانات حقيقية</h2>
            <p>اللقطات دي من نسخة العرض نفسها اللي هتفتحها تحت — نفس الشاشات اللي هتشتغل عليها.</p>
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

      <section class="section" id="pricing">
        <div class="wrap">
          <header class="sec-head">
            <span class="eyebrow">الأسعار</span>
            <h2>أسعار واضحة، مرة واحدة</h2>
            <p>الأسعار مقترحة وقابلة للتعديل حسب حجم الشركة وعدد المستخدمين — التنصيب والتدريب داخل السعر.</p>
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

      <section class="section demo" id="demo">
        <div class="wrap demo-grid">
          <div>
            <span class="eyebrow">جرّب الديمو</span>
            <h2>افتح النظام بنفسك في دقيقة</h2>
            <p>
              حساب العرض للقراءة فقط — بتشوف كل الشاشات والبيانات زي ما هي، من غير ما تعدّل حاجة.
              عايز تجرّب كأدمن بكل الصلاحيات؟ كلّمنا على واتساب ونجهزلك حساب.
            </p>
            <ul class="demo-list">
              <li><app-icon name="check" /> 9 شاشات: عملاء، عروض، مشاريع، جدول تركيب، ضمان، فواتير، تقارير، إعدادات</li>
              <li><app-icon name="check" /> بيانات شركة تركيب كاملة جاهزة للعرض على عميل</li>
              <li><app-icon name="check" /> شغال على الموبايل بنفس الشاشات</li>
            </ul>
            <a class="btn btn-wa btn-lg" [href]="wa" target="_blank" rel="noopener"><app-icon name="phone" /> {{ phone }}</a>
          </div>
          <app-login />
        </div>
      </section>

      <section class="band">
        <div class="wrap">
          <h2>عايز النظام ده لشركتك؟</h2>
          <p>ابعتلنا عدد الفنيين والمستخدمين، ونجهزهولك على بياناتك.</p>
          <a class="btn btn-dark btn-lg" [href]="wa" target="_blank" rel="noopener"><app-icon name="phone" /> {{ phone }}</a>
        </div>
      </section>

      <footer class="lp-foot">
        <div class="wrap">
          <span>© 2026 الحديدي للأنظمة والتركيبات — بلقاس، الدقهلية</span>
          <span>كاميرات مراقبة • تيار خفيف • سنترالات</span>
        </div>
      </footer>
    </div>
  `,
  styles: [
    `
      .lp { background: var(--bg); }
      .wrap { width: min(1140px, 100% - 32px); margin-inline: auto; }
      .eyebrow { display: inline-block; color: #b45309; background: var(--accent-soft); border-radius: 999px; padding: 4px 12px; font-size: 12px; font-weight: 700; margin-bottom: 12px; }

      .lp-top { background: #0b1220; color: #e2e8f0; position: sticky; top: 0; z-index: 30; }
      .lp-top .wrap { display: flex; align-items: center; gap: 14px; padding: 10px 0; }
      .brand { display: flex; align-items: center; gap: 10px; min-width: 0; }
      .brand .logo { width: 38px; height: 38px; border-radius: 11px; background: var(--accent); color: #201400; display: grid; place-items: center; font-weight: 800; }
      .brand b { display: block; font-size: 14px; }
      .brand span { display: block; font-size: 11px; color: #94a3b8; }
      .lp-top nav { display: none; gap: 18px; font-size: 13.5px; color: #cbd5e1; margin-inline-start: auto; }
      .lp-top nav a:hover { color: #fff; }
      .top-cta { display: flex; gap: 8px; margin-inline-start: auto; }
      @media (min-width: 900px) { .lp-top nav { display: flex; } .top-cta { margin-inline-start: 0; } }

      .hero { background: radial-gradient(120% 90% at 80% 0%, #1e293b 0%, #0b1220 55%, #0b1220 100%); color: #e2e8f0; padding: 34px 0 40px; }
      .hero-grid { display: grid; gap: 24px; }
      .hero h1 { font-size: clamp(24px, 6vw, 40px); line-height: 1.25; margin-bottom: 12px; color: #fff; }
      .hero p { color: #b6c2d4; font-size: 15px; max-width: 46ch; }
      .hero-actions { display: flex; flex-wrap: wrap; gap: 10px; margin: 20px 0 18px; }
      .hero-stats { list-style: none; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin: 0; }
      .hero-stats li { background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.09); border-radius: 14px; padding: 10px 12px; }
      .hero-stats b { display: block; font-size: 19px; color: var(--accent); }
      .hero-stats span { font-size: 11.5px; color: #b6c2d4; }
      .hero-shot { margin: 0; border-radius: 18px; overflow: hidden; box-shadow: 0 40px 80px -40px rgba(0,0,0,.9); border: 1px solid rgba(255,255,255,.12); }
      .hero-shot img { display: block; width: 100%; }
      @media (min-width: 900px) { .hero { padding: 56px 0 64px; } .hero-grid { grid-template-columns: 1.05fr .95fr; align-items: center; gap: 40px; } }

      .section { padding: 44px 0; scroll-margin-top: 78px; }
      section[id] { scroll-margin-top: 78px; }
      .section.alt { background: #fff; border-block: 1px solid var(--line); }
      .sec-head { max-width: 640px; margin-bottom: 26px; }
      .sec-head h2 { font-size: clamp(20px, 4.6vw, 28px); margin-bottom: 8px; }
      .sec-head p { color: var(--muted); }

      .cards { display: grid; gap: 12px; }
      .fcard { background: #fff; border: 1px solid var(--line); border-radius: var(--radius); padding: 18px; box-shadow: var(--shadow); }
      .fcard h3 { font-size: 15.5px; margin-bottom: 6px; }
      .fcard p { color: var(--muted); font-size: 13.5px; }
      .ficon { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 12px; background: var(--accent-soft); color: #b45309; margin-bottom: 12px; }
      @media (min-width: 700px) { .cards { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
      @media (min-width: 1000px) { .cards { grid-template-columns: repeat(3, minmax(0, 1fr)); } }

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

      .demo { background: #fff; border-block: 1px solid var(--line); }
      .demo-grid { display: grid; gap: 24px; align-items: center; }
      .demo h2 { font-size: clamp(20px, 4.6vw, 26px); margin-bottom: 8px; }
      .demo p { color: var(--muted); margin-bottom: 14px; }
      .demo-list { list-style: none; display: grid; gap: 9px; margin: 0 0 18px; padding: 0; font-size: 13.5px; }
      .demo-list li { display: flex; gap: 8px; align-items: flex-start; }
      .demo-list app-icon { color: var(--success); flex: none; margin-top: 3px; }
      .demo app-login { display: block; }
      @media (min-width: 900px) { .demo-grid { grid-template-columns: 1fr 420px; } }

      .band { background: linear-gradient(120deg, #0b1220, #1e293b); color: #fff; padding: 40px 0; text-align: center; }
      .band h2 { font-size: clamp(20px, 4.6vw, 26px); margin-bottom: 6px; }
      .band p { color: #b6c2d4; margin-bottom: 18px; }

      .lp-foot { background: #0b1220; color: #94a3b8; padding: 18px 0; font-size: 12.5px; border-top: 1px solid rgba(255,255,255,.08); }
      .lp-foot .wrap { display: flex; flex-wrap: wrap; gap: 6px 18px; justify-content: space-between; }

      .btn-lg { padding: 12px 20px; font-size: 15px; }
      .btn-accent { background: var(--accent); color: #201400; border: 1px solid #e79a06; font-weight: 700; }
      .btn-accent:hover { filter: brightness(1.04); }
      .btn-ghost { background: rgba(255,255,255,.08); color: #fff; border: 1px solid rgba(255,255,255,.18); }
      .btn-wa { background: #25d366; color: #04240f; border: 1px solid #1fb457; font-weight: 700; }
      .btn-dark { background: var(--accent); color: #201400; border: 1px solid #e79a06; font-weight: 700; }
      .lp .btn { display: inline-flex; align-items: center; gap: 7px; justify-content: center; }
    `,
  ],
})
export class LandingPage {
  readonly phone = '01000412617';
  private readonly waBase = 'https://wa.me/201000412617';
  readonly wa = `${this.waBase}?text=${encodeURIComponent('السلام عليكم، عايز أعرف أكتر عن نظام إدارة شركات التركيبات')}`;

  waFor(plan: string) {
    return `${this.waBase}?text=${encodeURIComponent(`السلام عليكم، مهتم بباقة «${plan}» لنظام شركات التركيبات`)}`;
  }

  readonly features = [
    { icon: 'users', title: 'العملاء', text: 'اسم وتليفون وعنوان ومصدر العميل وملاحظات، وكل عروضه ومشاريعه وإجمالي تعامله والمتبقي في صفحة واحدة.' },
    { icon: 'file', title: 'عروض الأسعار', text: 'بنود (كاميرا، DVR، كابل، تركيب) بالكمية والسعر، خصم وإجمالي، طباعة A4 أو PDF، وحالة: مسودة / مُرسل / مقبول / مرفوض.' },
    { icon: 'calendar', title: 'جدول التركيب', text: 'كل تركيب بتاريخه وفنيه وحالته وملاحظات الموقع، مرتب حسب اليوم — تعرف مين رايح فين بكرة.' },
    { icon: 'receipt', title: 'الفواتير والمدفوعات', text: 'فاتورة لكل مشروع ودفعات مسجلة، والمتبقي على كل مشروع ظاهر قدامك من غير حسابات يدوية.' },
    { icon: 'shield', title: 'الضمان', text: 'مدة الضمان محسوبة من تاريخ التركيب، وتنبيه قبل ما ينتهي بـ60 يوم عشان تبيع صيانة في وقتها.' },
    { icon: 'wrench', title: 'تذاكر الصيانة', text: 'كل زيارة صيانة على المشروع، مفتوحة ولا مقفولة، مع ملاحظات الفني والتاريخ.' },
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
}
