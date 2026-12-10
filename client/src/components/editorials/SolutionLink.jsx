import { Link } from 'react-router-dom';
import { BookOpen, PlayCircle } from 'lucide-react';

export const videoActionClass = 'inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs font-medium text-brand-300 hover:bg-ink-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-400';

export function solutionPath(slug, { video = false } = {}) {
  return `/editorials/${encodeURIComponent(slug)}${video ? '?tab=video' : ''}`;
}

export default function SolutionLink({ slug }) {
  return (
    <Link to={solutionPath(slug)} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-sm font-medium text-brand-300 hover:bg-ink-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-400">
      <BookOpen size={15} aria-hidden="true" />Solution
    </Link>
  );
}

export function VideoSolutionLink({ slug, title }) {
  return (
    <Link to={solutionPath(slug, { video: true })} className={videoActionClass} aria-label={`Watch video for ${title}`}>
      <PlayCircle size={14} aria-hidden="true" />Video
    </Link>
  );
}
