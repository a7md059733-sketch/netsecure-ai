# NetSecure Cloudflare Version

هذه نسخة جاهزة للعمل على **Cloudflare Pages + Pages Functions**.

## الملفات
- `index.html` واجهة الموقع
- `functions/api/chat.js` للشات
- `functions/api/scan-url.js` لفحص الروابط
- `functions/api/scan-file.js` لفحص الملفات

## خطوات الرفع على Cloudflare
1. ادخل **Cloudflare Dashboard**
2. افتح **Workers & Pages**
3. اختر **Create application**
4. اختر **Pages**
5. اختر **Upload assets** أو **Direct Upload**
6. ارفع محتويات هذا المجلد كاملًا
7. بعد إنشاء المشروع، ادخل إلى:
   - **Settings**
   - **Variables and Secrets**
8. أضف Secretين:
   - `OPENAI_API_KEY`
   - `VT_API_KEY`
9. احفظ ثم أعد النشر

## نقاط مهمة
- لا تضع أي API key داخل `index.html`
- هذه النسخة تستدعي:
  - `/api/chat`
  - `/api/scan-url`
  - `/api/scan-file`
- أي شخص يقدر يفتح رابط الموقع مباشرة بعد النشر

## ملاحظات
- إذا أردت تقليل التكلفة، يمكنك لاحقًا إضافة rate limiting أو Turnstile
- إذا كان ملف الرفع كبيرًا جدًا، قد تحتاج لاحقًا حلًا يعتمد على R2 أو خدمة خلفية مخصصة
