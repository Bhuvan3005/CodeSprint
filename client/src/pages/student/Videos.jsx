import { useEffect, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, PlayCircle, Search } from 'lucide-react';
import { useFetch, useDebounced } from '../../hooks/useFetch';
import { videoApi } from '../../services';
import { EmptyState, ErrorState, PageHeader, Pagination, SkeletonCards } from '../../components/common/ui';
import VideoCard from '../../components/videos/VideoCard';
import VideoPlayer from '../../components/videos/VideoPlayer';
import { solutionPath } from '../../components/editorials/SolutionLink';
import { DIFFICULTIES, TOPICS } from '../../utils/format';

export function VideoLibrary() {
  const [sp] = useSearchParams();
  const [f, setF] = useState({ search: sp.get('q') || '', difficulty: '', topic: '' });
  useEffect(() => { setF((x) => ({ ...x, search: sp.get('q') || '' })); }, [sp]);
  const [page, setPage] = useState(1);
  const q = useDebounced(f.search);
  useEffect(() => { setPage(1); }, [q, f.difficulty, f.topic]);
  const { data, loading, error, reload } = useFetch(() => videoApi.list({ ...f, search: q, page, limit: 12 }), [q, f.difficulty, f.topic, page]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <div className="page">
      <PageHeader title="Video solutions" subtitle="Walkthroughs of every daily question, with chapters you can jump to." />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" /><input className="input !pl-9" placeholder="Search by question…" value={f.search} onChange={set('search')} aria-label="Search videos" /></div>
        <select className="input" value={f.difficulty} onChange={set('difficulty')} aria-label="Difficulty"><option value="">All difficulties</option>{DIFFICULTIES.map((d) => <option key={d}>{d}</option>)}</select>
        <select className="input" value={f.topic} onChange={set('topic')} aria-label="Topic"><option value="">All topics</option>{TOPICS.map((t) => <option key={t}>{t}</option>)}</select>
      </div>
      {error ? <ErrorState error={error} onRetry={reload} /> : loading && !data ? <SkeletonCards count={6} className="h-64" /> : data.items.length === 0
        ? <EmptyState icon={PlayCircle} title="No videos found" hint="Try different filters. New solutions are added regularly." />
        : (<><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{data.items.map((v) => <VideoCard key={v.id} video={v} />)}</div><Pagination pagination={data.pagination} onPage={setPage} /></>)}
    </div>
  );
}

export function VideoDetail() {
  const { slug } = useParams();
  return <VideoSolution key={slug} id={slug} />;
}

function VideoSolution({ id }) {
  const { data, loading, error, reload } = useFetch(() => videoApi.get(encodeURIComponent(id)), [id]);
  if (error) {
    return (
      <div className="page">
        <Link to="/videos" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-400 hover:text-white">
          <ArrowLeft size={15} />All videos
        </Link>
        {error.status === 404 ? <EmptyState icon={PlayCircle} title="Video not available" /> : <ErrorState error={error} onRetry={reload} />}
      </div>
    );
  }
  if (loading) return <div className="page"><SkeletonCards count={1} className="h-56" /></div>;
  const { video, questionReleased } = data;
  if (questionReleased && video.question) return <Navigate to={solutionPath(video.question.slug, { video: true })} replace />;
  return (
    <div className="page">
      <Link to="/videos" className="text-sm text-brand-300 hover:underline">All videos</Link>
      <PageHeader title={video.title} subtitle={video.description} />
      <VideoPlayer src={video.secureUrl} poster={video.thumbnailUrl} chapters={video.chapters} />
    </div>
  );
}
