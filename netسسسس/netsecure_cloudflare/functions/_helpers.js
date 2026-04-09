export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=UTF-8',
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET,POST,OPTIONS',
      'access-control-allow-headers': 'Content-Type'
    }
  });
}

export function options() {
  return new Response(null, {
    status: 204,
    headers: {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET,POST,OPTIONS',
      'access-control-allow-headers': 'Content-Type'
    }
  });
}

export async function callOpenAI(env, promptOrMessages) {
  const input = Array.isArray(promptOrMessages)
    ? promptOrMessages.map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content }))
    : promptOrMessages;

  const payload = {
    model: 'gpt-4.1-mini',
    input,
    max_output_tokens: 500,
    text: { format: { type: 'text' } }
  };

  const res = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${env.OPENAI_API_KEY}`
    },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`OpenAI error ${res.status}: ${text}`);
  }

  const data = await res.json();
  return data.output_text || 'تعذر الحصول على إجابة حالياً.';
}

export function summarizeVerdict(risk) {
  if (risk >= 20) return { status: 'danger', label: 'خطير', emoji: '⚠️' };
  if (risk >= 5) return { status: 'warning', label: 'مشبوه', emoji: '⚠️' };
  return { status: 'safe', label: 'آمن', emoji: '✅' };
}

export async function pollVirusTotal(env, analysisId, retries = 20, delayMs = 2000) {
  for (let i = 0; i < retries; i++) {
    const check = await fetch(`https://www.virustotal.com/api/v3/analyses/${analysisId}`, {
      headers: { 'x-apikey': env.VT_API_KEY }
    });

    if (!check.ok) {
      const text = await check.text();
      throw new Error(`VirusTotal poll error ${check.status}: ${text}`);
    }

    const data = await check.json();
    if (data?.data?.attributes?.status === 'completed') {
      return data.data.attributes.stats;
    }
    await new Promise(r => setTimeout(r, delayMs));
  }
  return null;
}
