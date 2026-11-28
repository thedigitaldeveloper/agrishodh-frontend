import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/auth/auth-forms';
import { AuthShell } from '@/components/rs/auth-shell';
import { one, type SearchParams } from '@/components/ui/pagination';
import { safeRedirect } from '@/lib/auth/redirect';
import { getCurrentUser } from '@/lib/auth/session';
import { SITE_NAME } from '@/lib/env';
import { buildMetadata } from '@/lib/metadata';
export const metadata = {
  ...buildMetadata({
    title: 'Student login',
    description: `Sign in to your ${SITE_NAME} student account.`,
    path: '/login',
  }),
  robots: { index: false, follow: false },
};
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const next = one(params.next);
  if (await getCurrentUser()) redirect(safeRedirect(next, '/dashboard'));
  return (
    <AuthShell>
      <LoginForm next={next} />
    </AuthShell>
  );
}
