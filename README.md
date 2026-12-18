# موقع المكتب العقاري

موقع عام + لوحة تحكم، على GitHub Pages و Supabase.

- الموقع: https://abdallahfarghly44-sys.github.io/aqar/
- لوحة التحكم: https://abdallahfarghly44-sys.github.io/aqar/dashboard/

## إعداد أول مرة
1. ادخل لوحة التحكم، اضغط "نسيت كلمة السر"، واكتب بريدك، وحدد كلمة سر جديدة من اللينك اللي هيوصلك.
2. من تاب "المكتب" اكتب اسم المكتب، العنوان، الموبايل، واتساب، واللوجو.
3. من تاب "المستخدمون" ابعت اللينك لأبوك والشركاء، وحدد لكل واحد صلاحيته.
4. احذف العقارات التجريبية من تاب "العقارات" بزر واحد.

## الصلاحيات
| الصلاحية | يشوف | يعمل |
| --- | --- | --- |
| مدير عام | كل حاجة | كل حاجة + إدارة المستخدمين والصلاحيات |
| شريك / إدارة | كل العقارات والطلبات | يضيف ويعدل ويحذف أي عقار، يعدل بيانات المكتب، يعلّم عقار "تم البيع" |
| مبيعات | عقاراته فقط | يضيف عقار بصوره، يعدل عقاراته، ينشر، يعلّم "تم البيع" |

الصلاحيات مطبقة في قاعدة البيانات نفسها (Row Level Security)، مش مجرد أزرار مخفية.

### Public site content

Staff with an active admin or manager role can open **محتوى الموقع** in the dashboard. Its first screen edits the homepage headline and description, office address and phone, footer summary, and About copy. Select a page to edit other content and labels. Clear an override to restore the original text or image. The shared tab covers navigation, footer, catalog labels and the hero logo; the home tab covers the wide and portrait backgrounds. The **إعدادات الموقع** tab remains the source for the office identity, contact links and colours. Listing data is edited in **العقارات**.

The SQL migrations in `supabase/migrations/` add the copy catalog, the manager-only save functions and the public image bucket with restricted writes. The original text and image paths remain as fallbacks. The dashboard edits metadata in the browser; link crawlers that only read the static GitHub Pages response see static metadata until a separate static publishing step updates it. The Demo disclosure and transactional behaviour are not editable copy.
