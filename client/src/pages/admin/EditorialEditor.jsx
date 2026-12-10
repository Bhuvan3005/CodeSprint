import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Button from '../../components/common/Button';
import { ErrorState, PageHeader, Skeleton } from '../../components/common/ui';
import WrittenSolution, { languages } from '../../components/editorials/WrittenSolution';
import { twoSumEditorial } from '../../components/editorials/twoSum';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useFetch } from '../../hooks/useFetch';
import { adminApi } from '../../services';

const blankApproach = () => ({ title: '', explanation: '', time: '', space: '', code: { cpp: '', java: '', python: '' } });

function EditorialForm({ data, id }) {
  const toast = useToast();
  const [editorial, setEditorial] = useState(data.editorial || { intuition: '', approaches: [blankApproach()] });
  const [published, setPublished] = useState(data.published);
  const [preview, setPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const updateApproach = (index, patch) => setEditorial((current) => ({
    ...current, approaches: current.approaches.map((approach, i) => i === index ? { ...approach, ...patch } : approach),
  }));

  async function save(nextPublished) {
    setError('');
    setSaving(true);
    try {
      const response = await adminApi.saveEditorial(id, { ...editorial, published: nextPublished });
      setPublished(response.published);
      toast.success(response.published ? 'Editorial published' : 'Draft saved');
    } catch (err) {
      setError(err.details?.map((detail) => detail.message).join('. ') || err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader title={`Editorial · ${data.question.title}`} subtitle={published ? 'Published' : 'Draft'}
        actions={<Button variant="ghost" to={`/admin/videos?question=${id}`}>Manage video</Button>} />
      <div className="mb-4 flex flex-wrap gap-2">
        <Button variant="ghost" onClick={() => setPreview(!preview)}>{preview ? 'Back to editing' : 'Preview written solution'}</Button>
        {!data.editorial && data.question.slug === 'two-sum' && !editorial.intuition && (
          <Button variant="ghost" onClick={() => setEditorial(twoSumEditorial)}>Load Two Sum example</Button>
        )}
      </div>
      {preview ? <WrittenSolution editorial={editorial} /> : (
        <div className="space-y-4">
          <label className="card block space-y-2 p-4">
            <span className="font-semibold">Intuition (Markdown)</span>
            <textarea className="input min-h-32" maxLength={2000} value={editorial.intuition}
              onChange={(e) => setEditorial({ ...editorial, intuition: e.target.value })} />
          </label>
          {editorial.approaches.map((approach, index) => (
            <fieldset key={index} className="card grid min-w-0 gap-4 p-4 sm:grid-cols-2">
              <legend className="px-1 font-semibold">Approach {index + 1}</legend>
              <label className="space-y-1 sm:col-span-2"><span>Approach title</span>
                <input className="input" maxLength={100} value={approach.title}
                  onChange={(e) => updateApproach(index, { title: e.target.value })} />
              </label>
              <label className="space-y-1 sm:col-span-2"><span>Explanation (Markdown)</span>
                <textarea className="input min-h-28" maxLength={1500} value={approach.explanation}
                  onChange={(e) => updateApproach(index, { explanation: e.target.value })} />
              </label>
              {Object.entries({ time: 'Time complexity', space: 'Space complexity' }).map(([key, label]) => (
                <label key={key} className="space-y-1"><span>{label}</span>
                  <input className="input" maxLength={100} value={approach[key]}
                    onChange={(e) => updateApproach(index, { [key]: e.target.value })} />
                </label>
              ))}
              {Object.entries(languages).map(([key, label]) => (
                <label key={key} className="space-y-1 sm:col-span-2"><span>{label} code</span>
                  <textarea className="input min-h-28 font-mono" spellCheck={false} maxLength={2500} value={approach.code[key]}
                    onChange={(e) => updateApproach(index, { code: { ...approach.code, [key]: e.target.value } })} />
                </label>
              ))}
              <Button variant="ghost" size="sm" onClick={() => setEditorial({
                ...editorial, approaches: editorial.approaches.filter((_, i) => i !== index),
              })}>Remove approach</Button>
            </fieldset>
          ))}
          {editorial.approaches.length < 3 && <Button variant="ghost" onClick={() => setEditorial({
            ...editorial, approaches: [...editorial.approaches, blankApproach()],
          })}>Add approach</Button>}
        </div>
      )}
      {error && <p className="mt-4 text-sm text-rose-300" role="alert">{error}</p>}
      <div className="mt-5 flex flex-wrap gap-2">
        <Button variant="ghost" disabled={saving} onClick={() => save(false)}>{published ? 'Unpublish to draft' : 'Save draft'}</Button>
        <Button variant="primary" disabled={saving} onClick={() => save(true)}>{published ? 'Update published editorial' : 'Publish editorial'}</Button>
      </div>
    </>
  );
}

function Editor({ id }) {
  const { data, loading, error, reload } = useFetch(() => adminApi.editorial(id), [id]);
  return (
    <div className="page">
      <Link to="/admin/questions" className="text-sm text-brand-300 hover:underline">Question bank</Link>
      {error ? <ErrorState error={error} onRetry={reload} /> : loading ? <Skeleton className="mt-4 h-48" /> :
        <EditorialForm data={data} id={id} />}
    </div>
  );
}

export default function EditorialEditor() {
  const { id } = useParams();
  const { isAdmin } = useAuth();
  if (!isAdmin) return <div className="page"><PageHeader title="Admin access required" /></div>;
  return <Editor key={id} id={id} />;
}
