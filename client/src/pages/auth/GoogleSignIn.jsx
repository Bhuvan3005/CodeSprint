import { useSearchParams } from 'react-router-dom';
import { useFetch } from '../../hooks/useFetch';
import { authApi } from '../../services';

const messages = {
  failed: 'Google sign-in did not finish. Please try again.',
  existing: 'This Google account could not be linked. Contact an administrator for help.',
  suspended: 'Your account is suspended. Contact an administrator.',
  unavailable: 'Google sign-in is currently unavailable.',
};

export default function GoogleSignIn() {
  const [search] = useSearchParams();
  const { data, loading, error } = useFetch(authApi.googleStatus);
  const message = Object.hasOwn(messages, search.get('google')) ? messages[search.get('google')] : null;
  const unavailable = error ? 'Google sign-in is temporarily unavailable.' : 'Google sign-in has not been configured yet.';
  const buttonClass = 'inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-full border border-[#8e918f] bg-[#131314] px-5 text-sm font-medium text-[#e3e3e3] transition-colors hover:bg-[#262627] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8ab4f8] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-[#131314]';
  const label = (
    <>
      <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="" width="18" height="18" className="shrink-0" />
      Continue with Google
    </>
  );
  return (
    <div className="mt-7 space-y-3">
      {message && <p role="alert" className="text-sm text-rose-300">{message}</p>}
      {data?.enabled
        ? <a href="/api/auth/google/start" className={buttonClass}>{label}</a>
        : <button type="button" disabled className={buttonClass}>{label}</button>}
      {!loading && !data?.enabled && !message && <p className="text-center text-sm text-zinc-400">{unavailable}</p>}
    </div>
  );
}
