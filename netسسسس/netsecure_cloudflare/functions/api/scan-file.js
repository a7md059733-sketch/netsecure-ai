import { json, options, callOpenAI, summarizeVerdict, pollVirusTotal } from '../_helpers.js';

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method === 'OPTIONS') return options();
  if (request.method !== 'POST') return json({ status: 'warning', reply: 'Method not allowed' }, 405);

  try {
    const formData = await request.formData();
    const file = formData.get('file');
    if (!file || typeof file === 'string') {
      return json({ status: 'warning', reply: 'لم يتم اختيار ملف.' }, 400);
    }

    const uploadData = new FormData();
    uploadData.append('file', file, file.name || 'upload.bin');

    const submit = await fetch('https://www.virustotal.com/api/v3/files', {
      method: 'POST',
      headers: { 'x-apikey': env.VT_API_KEY },
      body: uploadData
    });

    if (!submit.ok) {
      const text = await submit.text();
      throw new Error(`VirusTotal file submit error ${submit.status}: ${text}`);
    }

    const submitData = await submit.json();
    const analysisId = submitData?.data?.id;
    const stats = await pollVirusTotal(env, analysisId, 12, 1500);

    if (!stats) {
      return json({ status: 'warning', reply: '⏳ تم رفع الملف، لكن النتيجة لم تجهز بعد. جرّب مرة أخرى بعد قليل.' });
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
      ai = await callOpenAI(env, `اشرح بالعربية في سطرين فقط نتيجة فحص ملف اسمه ${file.name}. الحكم: ${verdict.label}. نسبة الخطورة: ${risk}%. أعطِ نصيحة قصيرة وواضحة.`);
    } catch {
      ai = verdict.label === 'آمن' ? 'يبدو الملف آمنًا، لكن تأكد دائمًا من المصدر.' : 'تعامل مع الملف بحذر ولا تفتحه إلا بعد التحقق من المصدر.';
    }

    const reply = `${verdict.emoji} الملف ${file.name} ${verdict.label}\nRisk Score: ${risk}%\n\nMalicious: ${malicious}\nSuspicious: ${suspicious}\nHarmless: ${harmless}\nUndetected: ${undetected}\n\n${ai}`;
    return json({ status: verdict.status, reply });
  } catch (error) {
    return json({ status: 'danger', reply: 'حدث خطأ أثناء فحص الملف.' }, 500);
  }
}
