import { useState } from 'react';
import ReactMarkdown from 'react-markdown';

export const languages = { cpp: 'C++', java: 'Java', python: 'Python' };

function Markdown({ source }) {
  return (
    <div className="space-y-3 break-words text-sm leading-7 text-slate-200 [&_a]:text-brand-300 [&_a]:underline [&_code]:font-mono [&_li]:ml-5 [&_ol]:list-decimal [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-ink-950 [&_pre]:p-4 [&_ul]:list-disc">
      <ReactMarkdown skipHtml disallowedElements={['img']}>{source}</ReactMarkdown>
    </div>
  );
}

function Implementation({ code }) {
  const available = Object.keys(languages).filter((key) => code[key]?.trim());
  const [selected, setSelected] = useState(null);
  const language = available.includes(selected) ? selected : available[0];
  if (!language) return null;
  return (
    <div className="space-y-3">
      <h4 className="font-semibold">Implementation</h4>
      <div className="flex flex-wrap gap-2" aria-label="Code language">
        {available.map((key) => (
          <button key={key} type="button" onClick={() => setSelected(key)} aria-pressed={language === key}
            className="rounded-lg border border-white/10 px-3 py-1.5 text-sm aria-pressed:border-brand-500 aria-pressed:text-brand-300">
            {languages[key]}
          </button>
        ))}
      </div>
      <pre className="overflow-x-auto rounded-xl bg-ink-950 p-4 text-sm leading-6 text-slate-200"><code>{code[language]}</code></pre>
    </div>
  );
}

export default function WrittenSolution({ editorial }) {
  return (
    <div className="space-y-6">
      <section className="card space-y-2 p-5">
        <h2 className="text-lg font-semibold">Intuition</h2>
        <Markdown source={editorial.intuition} />
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Approaches</h2>
        {editorial.approaches.map((approach, index) => (
          <article key={index} className="card min-w-0 space-y-4 p-5">
            <h3 className="font-semibold">Approach {index + 1}{approach.title && ` — ${approach.title}`}</h3>
            <Markdown source={approach.explanation} />
            <Implementation code={approach.code} />
            <div className="space-y-1 border-t border-white/10 pt-3">
              <h4 className="font-semibold">Time and space complexity</h4>
              <p className="text-sm text-slate-300">Time {approach.time || '—'} · Space {approach.space || '—'}</p>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
