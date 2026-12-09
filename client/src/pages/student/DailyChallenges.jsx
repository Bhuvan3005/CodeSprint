import { useEffect, useState } from 'react';
import { CalendarCheck, CheckCircle2, Sparkles } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { challengeApi } from '../../services';
import { useToast } from '../../context/ToastContext';
import { EmptyState, ErrorState, PageHeader, Pagination, SkeletonCards } from '../../components/common/ui';
import ChallengeCard from '../../components/challenges/ChallengeCard';
import { formatDate } from '../../utils/format';
import { useAuth } from '../../context/AuthContext';
import EligibilityNotice from '../../components/challenges/EligibilityNotice';

const linkStyle = 'inline-flex rounded-lg border border-white/20 px-3 py-2 text-sm text-brand-300 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-400';

export default function DailyChallenges() {
  const toast = useToast();
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const today = useFetch(() => challengeApi.today(), []);
  const history = useFetch(() => challengeApi.history({ page, limit: 7 }), [page]);
  const { reload: reloadToday } = today;
  const { reload: reloadHistory } = history;
  useEffect(() => {
    const refresh = () => {
      if (!document.hidden) {
        reloadToday();
        reloadHistory();
      }
    };
    window.addEventListener('focus', refresh);
    const interval = window.setInterval(refresh, 120000);
    return () => {
      window.removeEventListener('focus', refresh);
      window.clearInterval(interval);
    };
  }, [reloadToday, reloadHistory]);
  const [busyId, setBusyId] = useState(null);

  const complete = async (q) => {
    setBusyId(q.id);
    try {
      const r = await challengeApi.complete(q.id);
      toast.success(r.bonusSolved ? 'Today’s Challenge verified' : `+${r.pointsEarned} points${r.perfectDay ? ' · Both done! Daily bonus earned.' : ''}`);
      r.newBadges?.forEach((b) => toast.info(`Achievement unlocked: ${b.name}`));
      today.reload(); history.reload();
    } catch (err) { toast.error(err.message); } finally { setBusyId(null); }
  };

  const c = today.data?.challenge;
  const past = history.data?.items || [];

  return (
    <div className="page">
      <PageHeader title="Daily challenges" subtitle="Public LeetCode submissions are checked every two hours. Use “I solved it” to verify immediately." />
      <div className="mb-6"><EligibilityNotice user={user} /></div>

      {today.error ? <ErrorState error={today.error} onRetry={today.reload} /> : today.loading && !c ? <SkeletonCards count={2} className="h-56" /> : c ? (
        <section className="mb-10">
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <h2 className="flex items-center gap-2 text-lg font-semibold"><Sparkles size={18} className="text-brand-400" />Today · {formatDate(c.date)}</h2>
            <span className="rounded-full bg-ink-600 px-3 py-0.5 text-xs font-semibold text-slate-300">{c.completedCount}/{c.total} done</span>
            {c.perfect && <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-0.5 text-xs font-semibold text-emerald-300"><CheckCircle2 size={13} />Perfect day</span>}
          </div>
          {c.note && <p className="mb-3 text-sm text-slate-400">{c.note}</p>}
          <div className="grid gap-5 md:grid-cols-2">{c.questions.map((q, i) => <ChallengeCard key={q.id} question={q} index={i} busy={busyId === q.id} onComplete={complete} blocked={user?.role === 'ADMIN' || !user?.leetcodeUsername} />)}</div>
        </section>
      ) : <div className="mb-10"><EmptyState icon={CalendarCheck} title="No challenge today yet" hint="Check back soon. Today’s questions haven’t been published." /></div>}

      {c?.bonus && (
        <section className="mb-10">
          <h2 className="mb-3 text-lg font-semibold">Today’s Challenge</h2>
          <div className="max-w-xl"><ChallengeCard question={c.bonus} index={c.total} busy={busyId === c.bonus.id} onComplete={complete} blocked={!user?.leetcodeUsername} /></div>
        </section>
      )}

      <section className="mb-10" aria-labelledby="editorials-heading">
        <h2 id="editorials-heading" className="mb-3 text-lg font-semibold">Editorials</h2>
        {c && (
          <div className="card mb-5 p-4">
            <h3 className="mb-3 font-semibold">Today’s questions</h3>
            <ul className="space-y-2">
              {[...c.questions, ...(c.bonus ? [c.bonus] : [])].map((q) => (
                <li key={q.id}><a className={linkStyle} href={q.editorialUrl} target="_blank" rel="noopener noreferrer">Editorial for {q.title}</a></li>
              ))}
            </ul>
          </div>
        )}
        <h3 className="mb-3 font-semibold">Previous days</h3>
        {history.error ? <ErrorState error={history.error} onRetry={history.reload} /> : history.loading && !history.data ? <SkeletonCards count={3} /> : past.length === 0
          ? <EmptyState title="No earlier challenges" hint="Past challenges will appear here." />
          : (
            <div className="space-y-3">
              {past.map((day) => (
                <div key={day.id} className="card p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="font-semibold text-white">{formatDate(day.date, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                    <span className={`text-xs font-semibold ${day.perfect ? 'text-emerald-300' : 'text-slate-400'}`}>{day.completedCount}/{day.total} completed</span>
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">{[...day.questions, ...(day.bonus ? [day.bonus] : [])].map((q) => (
                    <div key={q.id} className="flex items-center justify-between gap-3 rounded-xl border border-ink-500/50 bg-ink-700/30 px-3 py-2.5">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-100">{q.title}</div>
                        <span className="text-xs text-slate-400">{q.isBonus ? 'Today’s Challenge · ' : ''}{q.difficulty}</span>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <a className={linkStyle} href={q.leetcodeUrl} target="_blank" rel="noopener noreferrer" aria-label={`Open ${q.title} on LeetCode`}>Open problem</a>
                          <a className={linkStyle} href={q.editorialUrl} target="_blank" rel="noopener noreferrer" aria-label={`Read editorial for ${q.title}`}>Read editorial</a>
                        </div>
                      </div>
                      {q.completed ? <span className="text-xs font-medium text-emerald-400">Solved</span> : <span className="text-xs text-slate-500">missed</span>}
                    </div>))}</div>
                </div>
              ))}
              <Pagination pagination={history.data?.pagination} onPage={setPage} />
            </div>
          )}
      </section>
    </div>
  );
}
