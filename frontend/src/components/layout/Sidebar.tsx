import { Mail, Inbox, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth, useLogout } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

export function Sidebar() {
  const { data: user } = useAuth();
  const { mutate: logout, isPending } = useLogout();

  return (
    <aside className="flex h-screen w-56 flex-col border-r border-gray-100 bg-white px-4 py-6">
      <div className="mb-8 flex items-center gap-2 px-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600">
          <Inbox className="h-4 w-4 text-white" />
        </div>
        <span className="text-[15px] font-semibold text-gray-900">InboxClean</span>
      </div>

      <nav className="flex-1 space-y-1">
        <a
          href="/dashboard"
          className={cn(
            'flex items-center gap-2.5 rounded-md px-2 py-2 text-sm font-medium text-gray-700',
            'bg-blue-50 text-blue-700'
          )}
        >
          <Mail className="h-4 w-4" />
          Inbox
        </a>
      </nav>

      <div className="border-t border-gray-100 pt-4">
        {user && (
          <div className="mb-3 flex items-center gap-2.5 px-2">
            {user.picture ? (
              <img
                src={user.picture}
                alt={user.name ?? user.email}
                className="h-7 w-7 rounded-full"
              />
            ) : (
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-100 text-xs font-medium text-blue-700">
                {(user.name ?? user.email)[0].toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-gray-900">{user.name ?? 'User'}</p>
              <p className="truncate text-xs text-gray-500">{user.email}</p>
            </div>
          </div>
        )}
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start gap-2 text-gray-500 hover:text-gray-700"
          onClick={() => logout()}
          disabled={isPending}
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </Button>
      </div>
    </aside>
  );
}
