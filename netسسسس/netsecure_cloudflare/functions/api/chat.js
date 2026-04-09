import { json, options, callOpenAI } from '../_helpers.js';

export async function onRequest(context) {
  const { request, env } = context;

  if (request.method === 'OPTIONS') return options();
  if (request.method !== 'POST') return json({ status: 'warning', reply: 'Method not allowed' }, 405);

  try {
    const { message, history = [] } = await request.json();
    if (!message || !String(message).trim()) {
      return json({ status: 'warning', reply: 'الرجاء كتابة سؤال.' }, 400);
    }

    const messages = [
      {
        role: 'user',
        content: 'أنت مساعد متخصص في أمن الشبكات. أجب دائمًا بالعربية بشكل مختصر وواضح وسهل الفهم. إذا كان السؤال خارج الأمن، أجب باختصار ثم اربطه بالأمان إن أمكن.'
      },
      ...history.slice(-6),
      { role: 'user', content: String(message).trim() }
    ];

    const reply = await callOpenAI(env, messages);
    return json({ status: 'safe', reply });
  } catch (error) {
    return json({ status: 'danger', reply: 'حدث خطأ أثناء معالجة السؤال.' }, 500);
  }
}
