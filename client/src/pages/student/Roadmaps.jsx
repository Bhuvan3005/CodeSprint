import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import Button from '../../components/common/Button';
import { DifficultyBadge, EmptyState, ErrorState, Modal, PageHeader, Skeleton } from '../../components/common/ui';
import VideoPlayer from '../../components/videos/VideoPlayer';
import { useToast } from '../../context/ToastContext';
import { useFetch } from '../../hooks/useFetch';
import { roadmapApi, videoApi } from '../../services';

export function Roadmaps() {
  const { data, loading, error, reload } = useFetch(roadmapApi.list);
  return (
    <div className="page">
      <PageHeader title="Roadmaps" />
      {error ? <ErrorState error={error} onRetry={reload} /> : loading ? <Skeleton className="h-36" /> :
        data.items.length ? <div className="grid gap-4 sm:grid-cols-2">
          {data.items.map((roadmap) => (
            <Link key={roadmap.id} to={roadmap.id} className="card space-y-2 p-5 hover:border-brand-500">
              <h2 className="text-lg font-semibold">{roadmap.title}</h2>
              {roadmap.description && <p className="text-sm text-slate-400">{roadmap.description}</p>}
              <p className="text-sm text-slate-300">{roadmap.completed} of {roadmap.total} completed</p>
              <progress className="w-full accent-brand-500" max={100} value={roadmap.percent} aria-label="Roadmap progress" />
            </Link>
          ))}
        </div> : <EmptyState title="No published roadmaps" />}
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
      <Link className="text-sm text-brand-400 hover:underline" to="/roadmaps">All roadmaps</Link>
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
