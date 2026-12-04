import { useState, type FormEvent } from 'react';
import { Lock } from 'lucide-react';

interface AuthGateProps {
  initialBaseUrl: string;
  onConnect: (apiBaseUrl: string, authToken: string) => Promise<void>;
}

export function AuthGate({ initialBaseUrl, onConnect }: AuthGateProps) {
  const [baseUrl, setBaseUrl] = useState(initialBaseUrl);
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await onConnect(baseUrl, token.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connection failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 p-6 dark:bg-zinc-950">
      <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-5">
          <span className="inline-flex items-center gap-1.5 rounded border border-zinc-900 px-2 py-0.5 font-mono text-[11px] font-bold tracking-wider dark:border-zinc-200">
            <Lock className="h-3 w-3" /> ADMIN V2
          </span>
          <h1 className="mt-2.5 text-lg font-semibold text-zinc-950 dark:text-zinc-50">
            Admin Control Center
          </h1>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Connect directly to your live database API. Zero source-code coupling.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid gap-3.5">
          <label className="grid gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300">
            <span>API Base URL</span>
            <input
              type="url"
              required
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="https://your-app.pages.dev"
              className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-blue-600 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </label>

          <label className="grid gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300">
            <span>
              API Auth Token{' '}
              <span className="font-normal text-zinc-400">(optional if public)</span>
            </span>
            <input
              type="password"
              autoComplete="off"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Bearer / API_AUTH_TOKEN"
              className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-blue-600 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="mt-1 w-full rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'Connecting...' : 'Connect & Sync Schema'}
          </button>
        </form>
      </div>
    </div>
  );
}
