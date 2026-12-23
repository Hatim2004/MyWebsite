'use client';
import { useEffect, useState } from 'react';

const t = {
  en: {
    other: 'العربية', name: 'Hatim Alanzi',
    intro: 'AI engineer in Riyadh who builds solutions with language models.',
    title: 'Ask my CV', ask: 'Ask', hint: 'Ask about skills or projects',
    wait: 'Searching the CV…', fail: 'Connection failed. Check your network and try again.',
    examples: ['Who is Hatim?', 'What are his skills?', 'What are his main projects?', 'How can I contact him?'],
  },
  ar: {
    other: 'English', name: 'حاتم صقر العنزي',
    intro: 'مهندس ذكاء اصطناعي في الرياض، يبني حلولًا باستخدام النماذج اللغوية.',
    title: 'اسأل سيرتي الذاتية', ask: 'اسأل', hint: 'اسأل عن المهارات أو المشاريع',
    wait: 'جارٍ البحث في السيرة…', fail: 'تعذّر الاتصال. تحقق من الشبكة وحاول مرة أخرى.',
    examples: ['من هو حاتم؟', 'ما مهاراته؟', 'ما أبرز مشاريعه؟', 'كيف أتواصل معه؟'],
  },
};

export default function Page() {
  const [lang, setLang] = useState('ar');
  const [log, setLog] = useState([]);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const s = t[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  async function ask(question) {
    if (!question.trim() || busy) return;
    setBusy(true); setQ('');
    setLog((l) => [...l, { me: true, text: question }]);
    let text;
    try {
      const r = await fetch('/api/chat', { method: 'POST', body: JSON.stringify({ question }) });
      const d = await r.json();
      text = d.answer || d.error;
    } catch { text = s.fail; }
    setLog((l) => [...l, { text }]);
    setBusy(false);
  }

  return (
    <main>
      <button className="lang" onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}>{s.other}</button>
      <img className="avatar" src="/profile.jpg" alt={s.name} />
      <h1>{s.name}</h1>
      <p>{s.intro}</p>
      <p className="links"><a href="https://huggingface.co/Hatim2221">Hugging Face</a><a href="https://linkedin.com/in/hatim-alanzi-128365251">LinkedIn</a><a href="https://github.com/Hatim2221">GitHub</a></p>
      <section className="chat">

      <h2>{s.title}</h2>
      {s.examples.map((e) => <button className="ex" key={e} onClick={() => ask(e)}>{e}</button>)}
      <div aria-live="polite">
        {log.map((m, i) => <p key={i} dir="auto" className={m.me ? 'me' : 'bot'}>{m.text}</p>)}
        {busy && <p className="bot">{s.wait}</p>}
      </div>
      <div className="row">
        <input value={q} maxLength={500} dir="auto" aria-label={s.hint} placeholder={s.hint} 
          onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && ask(q)} />
        <button className="send" onClick={() => ask(q)} disabled={busy}>{s.ask}</button>
      </div>
      </section>
    </main>
  );
}