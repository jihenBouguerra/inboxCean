import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Inbox, ShieldCheck, Zap, Mail } from 'lucide-react';
import { GoogleLoginButton } from '@/components/auth/GoogleLoginButton';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

export function LoginPage() {
  const { data: user, isLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    if (user) navigate('/dashboard', { replace: true });
  }, [user, navigate]);

  useEffect(() => {
    const error = searchParams.get('error');
    if (error === 'auth_failed') toast.error('Authentication failed. Please try again.');
    if (error === 'invalid_state') toast.error('Invalid session state. Please try again.');
  }, [searchParams]);

  if (isLoading) return null;

  return (
    <div className="flex min-h-screen bg-gray-50">
      <div className="flex flex-1 flex-col items-center justify-center px-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 shadow-md shadow-blue-200">
              <Inbox className="h-6 w-6 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">InboxClean</h1>
            <p className="mt-2 text-sm text-gray-500">
              Clean your Gmail inbox in minutes
            </p>
          </div>

          <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
            <GoogleLoginButton />
            <p className="mt-4 text-center text-xs text-gray-400">
              We only request read-only access to fetch email metadata. No email bodies are stored.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-3 gap-4 text-center">
            {[
              { icon: ShieldCheck, label: 'Secure', desc: 'OAuth 2.0' },
              { icon: Zap, label: 'Fast', desc: 'Metadata only' },
              { icon: Mail, label: 'Smart', desc: 'Detects subscriptions' },
            ].map(({ icon: Icon, label, desc }) => (
              <div key={label} className="space-y-1">
                <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-lg bg-gray-100">
                  <Icon className="h-4 w-4 text-gray-500" />
                </div>
                <p className="text-xs font-medium text-gray-700">{label}</p>
                <p className="text-xs text-gray-400">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
