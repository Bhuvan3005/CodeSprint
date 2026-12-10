import { useRef, useState } from 'react';
import { ListVideo } from 'lucide-react';
import { formatDuration } from '../../utils/format';
import { cn } from '../../utils/format';

/** Plays a Cloudinary secure URL with clickable chapter timestamps. */
export default function VideoPlayer({ src, poster, chapters = [] }) {
  const ref = useRef(null);
  const [now, setNow] = useState(0);
  const seek = (t) => { if (ref.current) { ref.current.currentTime = t; ref.current.play().catch(() => {}); } };
  const active = [...chapters].reverse().find((c) => now >= c.startSeconds);

  return (
    <div className={cn('grid gap-4', chapters.length > 0 && 'lg:grid-cols-[minmax(0,1fr)_240px]')}>
      <div className="min-w-0 overflow-hidden rounded-2xl border border-ink-500/60 bg-black">
        <video ref={ref} src={src} poster={poster} controls preload="metadata" playsInline className="aspect-video w-full"
          onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)} />
      </div>
      <label className="flex items-center gap-2 text-sm text-slate-300 lg:col-start-1 lg:row-start-2">
        Playback speed
        <select className="rounded-lg border border-ink-500 bg-ink-900 px-2 py-1" defaultValue={1}
          onChange={(event) => { if (ref.current) ref.current.playbackRate = Number(event.target.value); }}>
          {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((rate) => <option key={rate} value={rate}>{rate}x</option>)}
        </select>
      </label>
      {chapters.length > 0 && (
        <aside className="card max-h-[420px] overflow-y-auto p-3 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div className="mb-2 flex items-center gap-2 px-2 text-xs font-semibold uppercase tracking-wider text-slate-400"><ListVideo size={14} />Chapters</div>
          <ul>
            {chapters.map((c) => (
              <li key={`${c.startSeconds}-${c.title}`}>
                <button onClick={() => seek(c.startSeconds)}
                  className={cn('flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm transition hover:bg-ink-600',
                    active?.startSeconds === c.startSeconds && 'bg-brand-500/15 text-white')}>
                  <span className="font-mono text-xs text-brand-400">{formatDuration(c.startSeconds)}</span>
                  <span className="flex-1 truncate">{c.title}</span>
                </button>
              </li>
            ))}
          </ul>
        </aside>
      )}
    </div>
  );
}
