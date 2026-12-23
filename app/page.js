'use client';
import { useState } from 'react';

const examples = ['What models has Hatim trained?', 'Does he know vLLM?', 'ما هي خبرات حاتم؟'];

export default function Page() {
  const [log, setLog] = useState([]);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);

  async function ask(question) {
    if (!question.trim() || busy) return;
    setBusy(true); setQ('');
    setLog((l) => [...l, { me: true, text: question }]);
    let text;
    try {
      const r = await fetch('/api/chat', { method: 'POST', body: JSON.stringify({ question }) });
      const d = await r.json();
      text = d.answer || d.error;
    } catch { text = 'Connection failed. Check your network and try again.'; }
    setLog((l) => [...l, { text }]);
    setBusy(false);
  }

  return (
    <main>
      <h1>Hatim Alanzi</h1>
      <p>AI/ML engineer in Riyadh who trains, fine-tunes and deploys language models.</p>
      <p><a href="https://huggingface.co/Hatim2221">Hugging Face</a> <a href="https://linkedin.com/in/hatim-alanzi-128365251">LinkedIn</a></p>
      <h2>Ask my CV</h2>
      {examples.map((e) => <button className="ex" key={e} onClick={() => ask(e)} dir="auto">{e}</button>)}
      <div aria-live="polite">
        {log.map((m, i) => <p key={i} dir="auto" className={m.me ? 'me' : 'bot'}>{m.text}</p>)}
        {busy && <p className="bot">Searching the CV…</p>}
      </div>
      <div className="row">
        <input value={q} maxLength={500} dir="auto" aria-label="Your question" placeholder="Ask about skills or projects"
          onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && ask(q)} />
        <button onClick={() => ask(q)} disabled={busy}>Ask</button>
      </div>
    </main>
  );
}
