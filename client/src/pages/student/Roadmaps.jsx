import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import Button from '../../components/common/Button';
import { DifficultyBadge, EmptyState, ErrorState, Modal, PageHeader, Pagination, Skeleton } from '../../components/common/ui';
import VideoPlayer from '../../components/videos/VideoPlayer';
import { useToast } from '../../context/ToastContext';
import { useFetch } from '../../hooks/useFetch';
import { challengeApi, roadmapApi, videoApi } from '../../services';
import { formatDate } from '../../utils/format';

export function Roadmaps() {
  const [page, setPage] = useState(1);
  const [question, setQuestion] = useState(null);
  const { data, loading, error, reload } = useFetch(() => challengeApi.roadmap({ page }), [page]);

  useEffect(() => {
    const refresh = () => { if (!document.hidden) reload(); };
    window.addEventListener('focus', refresh);
    const timer = window.setInterval(refresh, 30000);
    return () => {
      window.removeEventListener('focus', refresh);
      window.clearInterval(timer);
    };
  }, [reload]);

  return (
    <div className="page">
      <PageHeader title="Roadmap" />
      {error ? <ErrorState error={error} onRetry={reload} /> : loading && !data ? <Skeleton className="h-36" /> : (
        <div className="space-y-4">
          {!data.items.length && <EmptyState title="No questions on this page" />}
          {data.items.map((day) => (
            <section key={day.id} className="card p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold">Day {day.day}</h2>
                <time dateTime={day.date} className="text-sm text-slate-400">{formatDate(day.date)}</time>
              </div>
              <ol className="mt-2 divide-y divide-white/10">
                {day.questions.map((item) => (
                  <li key={item.id} className="flex flex-wrap items-center gap-3 py-3">
                    <a href={item.leetcodeUrl} target="_blank" rel="noreferrer" className="inline-flex flex-1 items-center gap-2 hover:underline">
                      {item.title}<ExternalLink size={14} className="shrink-0 text-slate-400" />
                    </a>
                    <DifficultyBadge level={item.difficulty} />
                    {item.completed && <span className="text-xs font-semibold text-emerald-300">Solved</span>}
                    {item.hasEditorial && <Button variant="ghost" size="sm" to={`/editorials/${item.slug}`}>View Solution</Button>}
                    {item.hasVideo && <Button variant="ghost" size="sm" onClick={() => setQuestion(item)}>Watch Solution</Button>}
                  </li>
                ))}
              </ol>
            </section>
          ))}
          <Pagination pagination={data.pagination} onPage={setPage} />
        </div>
      )}
      {question && <SolutionModal question={question} onClose={() => setQuestion(null)} />}
    </div>
  );
}

function SolutionModal({ question, onClose }) {
  const { data, loading, error, reload } = useFetch(() => videoApi.get(encodeURIComponent(question.slug)), [question.slug]);
  return (
    <Modal open wide title={data?.video.title || question.title} onClose={onClose}>
      {error ? <ErrorState error={error} onRetry={reload} /> : loading ? <Skeleton className="aspect-video" /> :
        <VideoPlayer src={data.video.secureUrl} chapters={data.video.chapters} />}
    </Modal>
  );
}

function RoadmapContent({ id }) {
  const { data, loading, error, reload } = useFetch(() => roadmapApi.get(id), [id]);
  const toast = useToast();
  const [question, setQuestion] = useState(null);
  const [saving, setSaving] = useState(null);

  const toggle = async (item) => {
    setSaving(item.id);
    try {
      await roadmapApi.setProgress(id, item.id, !item.completed);
      await reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(null);
    }
  };

  const roadmap = data?.roadmap;
  return (
    <div className="page">
      <Link className="text-sm text-brand-400 hover:underline" to="/roadmaps">Roadmap</Link>
      <PageHeader title={roadmap?.title || 'Roadmap'} subtitle={roadmap?.description} />
      {error ? <ErrorState error={error} onRetry={reload} /> : loading && !roadmap ? <Skeleton className="h-36" /> :
        roadmap.sections.map((section) => (
          <section className="mb-6 space-y-3" key={section.id}>
            <h2 className="text-xl font-semibold">{section.title}</h2>
            {section.topics.map((topic) => (
              <div key={topic.id} className="card p-4">
                <h3 className="font-semibold">{topic.title}</h3>
                {topic.description && <p className="mt-1 text-sm text-slate-400">{topic.description}</p>}
                <ul className="mt-2 divide-y divide-white/10">
                  {topic.questions.map((item) => (
                    <li key={item.id} className="flex flex-wrap items-center gap-3 py-3">
                      <input type="checkbox" checked={item.completed} disabled={saving !== null}
                        onChange={() => toggle(item)} aria-label={`${item.title} completed`} className="accent-brand-500" />
                      <a href={item.leetcodeUrl} target="_blank" rel="noreferrer" className="inline-flex flex-1 items-center gap-2 hover:underline">
                        {item.title}<ExternalLink size={14} className="shrink-0 text-slate-400" />
                      </a>
                      <DifficultyBadge level={item.difficulty} />
                      {item.hasEditorial && <Button variant="ghost" size="sm" to={`/editorials/${item.slug}`}>View Solution</Button>}
                      {item.hasVideo && <Button variant="ghost" size="sm" onClick={() => setQuestion(item)}>Watch Solution</Button>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        ))}
      {question && <SolutionModal question={question} onClose={() => setQuestion(null)} />}
    </div>
  );
}

export function RoadmapDetail() {
  const { id } = useParams();
  return <RoadmapContent key={id} id={id} />;
}
