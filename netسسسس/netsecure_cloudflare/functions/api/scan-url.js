import { json, options, callOpenAI, summarizeVerdict, pollVirusTotal } from '../_helpers.js';

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method === 'OPTIONS') return options();
  if (request.method !== 'POST') return json({ status: 'warning', reply: 'Method not allowed' }, 405);

  try {
    const { url } = await request.json();
    if (!url || (!String(url).startsWith('http://') && !String(url).startsWith('https://'))) {
      return json({ status: 'warning', reply: 'الرجاء إدخال رابط صحيح يبدأ بـ http:// أو https://' }, 400);
    }

    const submit = await fetch('https://www.virustotal.com/api/v3/urls', {
      method: 'POST',
      headers: {
        'x-apikey': env.VT_API_KEY,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams({ url: String(url).trim() })
    });

    if (!submit.ok) {
      const text = await submit.text();
      throw new Error(`VirusTotal submit error ${submit.status}: ${text}`);
    }

    const submitData = await submit.json();
    const analysisId = submitData?.data?.id;
    const stats = await pollVirusTotal(env, analysisId, 20, 2000);

    if (!stats) {
      return json({ status: 'warning', reply: '⏳ تم إرسال الرابط للفحص، لكن النتيجة لم تجهز بعد. جرّب مرة أخرى بعد قليل.' });
    }

    const malicious = stats.malicious || 0;
    const suspicious = stats.suspicious || 0;
    const harmless = stats.harmless || 0;
    const undetected = stats.undetected || 0;
    const total = malicious + suspicious + harmless + undetected;
    const risk = total ? Math.round(((malicious + suspicious) / total) * 100) : 0;
    const verdict = summarizeVerdict(risk);

    let ai = '';
    try {
      ai = await callOpenAI(env, `اشرح بالعربية في سطرين فقط نتيجة فحص هذا الرابط. الحكم: ${verdict.label}. نسبة الخطورة: ${risk}%. أعطِ نصيحة قصيرة وواضحة.`);
    } catch {
      ai = verdict.label === 'آمن' ? 'يبدو الرابط آمنًا، لكن تأكد دائمًا من المصدر.' : 'تعامل مع الرابط بحذر ولا تدخل بياناتك إلا بعد التحقق من المصدر.';
    }

    const reply = `${verdict.emoji} الرابط ${verdict.label}\nRisk Score: ${risk}%\n\nMalicious: ${malicious}\nSuspicious: ${suspicious}\nHarmless: ${harmless}\nUndetected: ${undetected}\n\n${ai}`;
    return json({ status: verdict.status, reply });
  } catch (error) {
    return json({ status: 'danger', reply: 'حدث خطأ أثناء فحص الرابط.' }, 500);
  }
}
