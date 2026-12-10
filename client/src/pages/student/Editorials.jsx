import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { PlayCircle } from 'lucide-react';
import { DifficultyBadge, EmptyState, ErrorState, PageHeader, Pagination, Skeleton, TopicTags } from '../../components/common/ui';
import { solutionPath, videoActionClass } from '../../components/editorials/SolutionLink';
import WrittenSolution from '../../components/editorials/WrittenSolution';
import { twoSumEditorial } from '../../components/editorials/twoSum';
import VideoPlayer from '../../components/videos/VideoPlayer';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../hooks/useFetch';
import { editorialApi, videoApi } from '../../services';
import { cn, formatDate } from '../../utils/format';

const filters = { all: 'All', today: 'Today', past: 'Past', videos: 'Videos' };
const filterStyle = 'rounded-lg border border-white/10 px-3 py-2 text-sm font-medium hover:bg-ink-700';
const activeStyle = 'border-brand-500/60 bg-brand-500/15 text-brand-300';
const exampleQuestion = { slug: 'two-sum', title: 'Two Sum', difficulty: 'Easy', topics: ['Arrays', 'Hashing'] };
const sampleToday = '2026-12-11';
const examples = [
  { day: 3, date: sampleToday, question: exampleQuestion },
  { day: 3, date: sampleToday, question: { slug: 'best-time-to-buy-and-sell-stock', title: 'Best Time to Buy and Sell Stock', difficulty: 'Easy', topics: ['Greedy'] } },
  { day: 2, date: '2026-12-10', question: { slug: 'reverse-linked-list', title: 'Reverse Linked List', difficulty: 'Easy', topics: ['Linked Lists'] } },
  { day: 2, date: '2026-12-10', question: { slug: 'linked-list-cycle', title: 'Linked List Cycle', difficulty: 'Easy', topics: ['Two Pointers'] } },
  { day: 1, date: '2026-12-09', question: { slug: 'contains-duplicate', title: 'Contains Duplicate', difficulty: 'Easy', topics: ['Hashing'] } },
];

function EditorialGroups({ items, today, sample }) {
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
          const canRead = !sample || question.slug === 'two-sum';
          return (
            <li key={question.slug} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                {canRead ? <Link className="font-medium hover:text-brand-300" to={sample ? `${path}?preview=sample` : path}>{question.title}</Link>
                  : <span className="font-medium">{question.title}</span>}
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

function EditorialList({ sample }) {
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch(() => {
    if (!sample) return editorialApi.list({ filter, page });
    return Promise.resolve({
      today: sampleToday,
      items: examples.filter(({ date }) => filter === 'all' || (filter === 'today' && date === sampleToday) ||
        (filter === 'past' && date < sampleToday)),
    });
  }, [filter, page, sample]);
  return (
    <div className="page">
      <PageHeader title="Editorials" subtitle={sample ? 'Sample layout' : 'Explore solutions to daily roadmap problems.'}
        actions={<Link className={filterStyle} to={sample ? '/editorials' : '/editorials?preview=sample'}>{sample ? 'Published editorials' : 'Preview sample layout'}</Link>} />
      <div className="mb-4 flex flex-wrap gap-2" aria-label="Filter editorials">
        {Object.entries(filters).map(([key, label]) => (
          <button key={key} type="button" aria-pressed={filter === key} className={cn(filterStyle, filter === key && activeStyle)}
            onClick={() => { setFilter(key); setPage(1); }}>{label}</button>
        ))}
      </div>
      {error ? <ErrorState error={error} onRetry={reload} /> : loading ? <Skeleton className="h-36" /> : (
        <div className="space-y-4">
          {data.items.length ? <EditorialGroups items={data.items} today={data.today} sample={sample} /> : <EmptyState title="No solutions in this view" />}
          {data.pagination && <Pagination pagination={data.pagination} onPage={setPage} />}
        </div>
      )}
    </div>
  );
}

export function Editorials() {
  const [params] = useSearchParams();
  const sample = params.get('preview') === 'sample';
  return <EditorialList key={String(sample)} sample={sample} />;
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

function EditorialDetailContent({ slug, sample }) {
  const [params, setParams] = useSearchParams();
  const { isAdmin } = useAuth();
  const { data, loading, error, reload } = useFetch(
    () => sample ? Promise.resolve({ question: exampleQuestion, day: 3, editorial: twoSumEditorial }) : editorialApi.get(slug),
    [slug, sample],
  );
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
        <Link to={sample ? '/editorials?preview=sample' : '/editorials'} className="text-brand-300 hover:underline">Editorials</Link>
        {day && <span>/ Day {day}</span>} <span>/ {question.title}</span>
      </nav>
      <PageHeader title={`${question.title} — Editorial`} subtitle={sample ? 'Sample solution' : undefined}
        actions={isAdmin && !sample && <Link className={filterStyle} to={`/admin/questions/${question.id}/editorial`}>Edit Editorial</Link>} />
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
  const [params] = useSearchParams();
  const sample = slug === 'two-sum' && params.get('preview') === 'sample';
  return <EditorialDetailContent key={`${slug}:${sample}`} slug={slug} sample={sample} />;
}
