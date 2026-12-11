import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { PlayCircle } from 'lucide-react';
import { DifficultyBadge, EmptyState, ErrorState, PageHeader, Pagination, Skeleton, TopicTags } from '../../components/common/ui';
import { solutionPath, videoActionClass } from '../../components/editorials/SolutionLink';
import WrittenSolution from '../../components/editorials/WrittenSolution';
import VideoPlayer from '../../components/videos/VideoPlayer';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../hooks/useFetch';
import { editorialApi, videoApi } from '../../services';
import { cn, formatDate } from '../../utils/format';

const filters = { all: 'All', today: 'Today', past: 'Past', videos: 'Videos' };
const filterStyle = 'rounded-lg border border-white/10 px-3 py-2 text-sm font-medium hover:bg-ink-700';
const activeStyle = 'border-brand-500/60 bg-brand-500/15 text-brand-300';
function EditorialGroups({ items, today }) {
  const groups = new Map();
  for (const item of items) {
    const group = groups.get(item.day) || { day: item.day, date: item.date, questions: [] };
    group.questions.push(item.question);
    groups.set(item.day, group);
  }
  return [...groups.values()].map(({ day, date, questions }) => (
    <section className="card p-4 sm:p-5" key={day ?? 'unassigned'}>
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{day ? `Day ${day}${date === today ? ' · Today' : ''}` : 'More questions'}</h2>
        {date && <time className="text-sm text-slate-400" dateTime={date}>{formatDate(date, { day: 'numeric', month: 'long' })}</time>}
      </header>
      <ul className="mt-2 divide-y divide-white/10">
        {questions.map((question) => {
          const path = solutionPath(question.slug);
          return (
            <li key={question.slug} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <Link className="font-medium hover:text-brand-300" to={path}>{question.title}</Link>
                <p className="mt-1 text-sm text-slate-400">{question.topics.join(' · ')}</p>
              </div>
              <DifficultyBadge level={question.difficulty} />
              {question.hasVideo && <PlayCircle size={17} className="text-brand-300" aria-label="Video available" />}
            </li>
          );
        })}
      </ul>
    </section>
  ));
}

export function Editorials() {
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch(() => editorialApi.list({ filter, page }), [filter, page]);
  return (
    <div className="page">
      <PageHeader title="Editorials" subtitle="Explore solutions to released daily challenges." />
      <div className="mb-4 flex flex-wrap gap-2" aria-label="Filter editorials">
        {Object.entries(filters).map(([key, label]) => (
          <button key={key} type="button" aria-pressed={filter === key} className={cn(filterStyle, filter === key && activeStyle)}
            onClick={() => { setFilter(key); setPage(1); }}>{label}</button>
        ))}
      </div>
      {error ? <ErrorState error={error} onRetry={reload} /> : loading ? <Skeleton className="h-36" /> : (
        <div className="space-y-4">
          {data.items.length ? <EditorialGroups items={data.items} today={data.today} /> : <EmptyState title="No solutions in this view" />}
          {data.pagination && <Pagination pagination={data.pagination} onPage={setPage} />}
        </div>
      )}
    </div>
  );
}

function EditorialVideo({ slug }) {
  const { data, loading, error, reload } = useFetch(() => videoApi.get(encodeURIComponent(slug)), [slug]);
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading) return <Skeleton className="aspect-video" />;
  const { video, related } = data;
  return (
    <div className="space-y-3">
      <VideoPlayer src={video.secureUrl} poster={video.thumbnailUrl} chapters={video.chapters} />
      {video.description && <p className="whitespace-pre-wrap text-sm text-slate-300">{video.description}</p>}
      {related?.length > 0 && (
        <div className="text-sm">
          <h3 className="font-semibold">Related video solutions</h3>
          <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
            {related.map((question) => <li key={question.id}><Link className="text-brand-300 hover:underline" to={solutionPath(question.slug, { video: true })}>{question.title}</Link></li>)}
          </ul>
        </div>
      )}
    </div>
  );
}

function EditorialDetailContent({ slug }) {
  const [params, setParams] = useSearchParams();
  const { isAdmin } = useAuth();
  const { data, loading, error, reload } = useFetch(() => editorialApi.get(slug), [slug]);
  if (loading) return <div className="page"><Skeleton className="h-40" /></div>;
  if (error) return <div className="page"><Link to="/editorials" className="mb-4 inline-block text-brand-300">Editorials</Link><ErrorState error={error} onRetry={reload} /></div>;

  const { question, day, editorial } = data;
  const showVideo = question.hasVideo && params.get('tab') === 'video';
  const toggleVideo = () => {
    const next = new URLSearchParams(params);
    if (showVideo) next.delete('tab');
    else next.set('tab', 'video');
    setParams(next, { replace: true, preventScrollReset: true });
  };
  return (
    <div className="page">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-slate-400">
        <Link to="/editorials" className="text-brand-300 hover:underline">Editorials</Link>
        {day && <span>/ Day {day}</span>} <span>/ {question.title}</span>
      </nav>
      <PageHeader title={`${question.title} — Editorial`}
        actions={isAdmin && <Link className={filterStyle} to={`/admin/questions/${question.id}/editorial`}>Edit Editorial</Link>} />
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <DifficultyBadge level={question.difficulty} />
        <TopicTags topics={question.topics} />
        {question.leetcodeUrl && <a href={question.leetcodeUrl} target="_blank" rel="noreferrer" className="text-sm text-brand-300 hover:underline">Solve Problem</a>}
      </div>
      {question.hasVideo && (
        <section className="mb-6 space-y-4" aria-label="Video solution">
          <button type="button" aria-expanded={showVideo} aria-controls="editorial-video" className={cn(videoActionClass, showVideo && activeStyle)} onClick={toggleVideo}>
            <PlayCircle size={14} aria-hidden="true" />{showVideo ? 'Hide Video' : 'Watch Video'}
          </button>
          <div id="editorial-video" hidden={!showVideo}>{showVideo && <EditorialVideo slug={slug} />}</div>
        </section>
      )}
      {editorial ? <WrittenSolution editorial={editorial} /> :
        <EmptyState title="Coming Soon" hint="The written solution hasn’t been published yet." />}
    </div>
  );
}

export function EditorialDetail() {
  const { slug } = useParams();
  return <EditorialDetailContent key={slug} slug={slug} />;
}
