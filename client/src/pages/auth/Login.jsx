import logo from '../../assets/mic.webp';
import GoogleSignIn from './GoogleSignIn';

const POINTS = [
  ['bg-mic-orange', 'A fresh pair of LeetCode problems every day'],
  ['bg-mic-amber', 'Points, streaks and badges that reward consistency'],
  ['bg-mic-green', 'Video walkthroughs with chapters'],
  ['bg-mic-blue', 'College-wise and global leaderboards'],
];

function BrandPanel() {
  return (
    <aside className="pointer-events-none relative hidden flex-col justify-between p-12 lg:flex xl:p-16">
      <img src={logo} alt="MIC" className="h-16 w-auto self-start rounded-2xl bg-white p-2.5" />

      <div className="max-w-md">
        <h2 className="font-display text-[44px] leading-[1.08] tracking-tight text-white xl:text-5xl">
          Two problems a day.<br />One steady habit.
        </h2>
        <p className="mt-5 font-body text-[15px] leading-relaxed text-zinc-400">
          Solve the daily pair on LeetCode, keep your streak alive and climb the leaderboards.
        </p>
        <ul className="mt-9 space-y-3.5">
          {POINTS.map(([dot, text]) => (
            <li key={text} className="flex items-center gap-3 text-sm text-zinc-300">
              <span className={`h-2 w-2 shrink-0 rounded-[3px] ${dot}`} />{text}
            </li>
          ))}
        </ul>
      </div>

      <p className="font-body text-xs text-zinc-500">Built for college students across India.</p>
    </aside>
  );
}

export default function Login() {
  return (
    <div className="relative isolate min-h-screen bg-black font-body text-white lg:grid lg:grid-cols-[5fr_6fr]">
      <BrandPanel />

      <main className="flex min-h-screen items-center justify-center px-5 py-12 sm:px-8 lg:min-h-0">
        <div className="w-full max-w-[400px]">
          <img src={logo} alt="MIC" className="mb-10 h-12 w-auto rounded-xl bg-white p-2 lg:hidden" />

          <h1 className="font-display text-4xl leading-tight text-white">Welcome back</h1>
          <p className="mt-2 text-[15px] text-zinc-400">Sign in or create your student account with Google.</p>

          <GoogleSignIn />
        </div>
      </main>
    </div>
  );
}
