import { useEffect, useState, type FormEvent } from 'react';
import { Lock } from 'lucide-react';
import { Badge, Button, Card, CardBody, CardHeader, Input } from './ui';

interface AuthGateProps {
  initialBaseUrl: string;
  initialError?: string | null;
  restoring?: boolean;
  onCancelRestore?: () => void;
  onConnect: (apiBaseUrl: string, authToken: string) => Promise<void>;
}

export function AuthGate({
  initialBaseUrl,
  initialError = null,
  restoring = false,
  onCancelRestore,
  onConnect,
}: AuthGateProps) {
  const [baseUrl, setBaseUrl] = useState(initialBaseUrl);
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

  useEffect(() => {
    setBaseUrl(initialBaseUrl);
  }, [initialBaseUrl]);

  useEffect(() => {
    setError(initialError);
  }, [initialError]);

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
    <div className="flex min-h-screen items-center justify-center bg-[var(--ui-bg)] p-4">
      <Card className="w-full max-w-sm">
        <CardHeader
          title={
            <span className="inline-flex items-center gap-2">
              <Lock className="h-3.5 w-3.5 text-[var(--ui-text-muted)]" />
              <span>Admin Control Center</span>
            </span>
          }
          trailing={<Badge>ADMIN V2</Badge>}
        />
        <CardBody className="p-4">
          {restoring ? (
            <div className="flex flex-col gap-3 py-1">
              <div className="text-xs text-[var(--ui-text-muted)]">
                Restoring active admin session...
              </div>
              {onCancelRestore && (
                <Button type="button" variant="secondary" onClick={onCancelRestore} className="w-full">
                  Cancel &amp; Sign In Manually
                </Button>
              )}
            </div>
          ) : (
            <>
              {error && (
                <div
                  role="alert"
                  className="mb-3 border border-[var(--ui-danger)]/45 bg-[var(--ui-danger-soft)] px-2.5 py-2 text-xs text-[var(--ui-danger)]"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                <label className="flex flex-col gap-1 text-xs text-[var(--ui-text-muted)]">
                  <span className="font-medium text-[var(--ui-text)]">API Base URL</span>
                  <Input
                    type="url"
                    required
                    value={baseUrl}
                    onChange={(e) => setBaseUrl(e.target.value)}
                    placeholder="https://your-app.pages.dev"
                  />
                </label>

                <label className="flex flex-col gap-1 text-xs text-[var(--ui-text-muted)]">
                  <span className="font-medium text-[var(--ui-text)]">
                    API Auth Token{' '}
                    <span className="font-normal text-[var(--ui-text-muted)]">(optional)</span>
                  </span>
                  <Input
                    type="password"
                    autoComplete="off"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    placeholder="Bearer / API_AUTH_TOKEN"
                  />
                </label>

                <Button type="submit" variant="primary" disabled={loading} className="mt-1 w-full">
                  {loading ? 'Connecting...' : 'Connect & Sync Schema'}
                </Button>
              </form>
            </>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
