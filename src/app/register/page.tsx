import { redirect } from 'next/navigation';
import { RegisterForm } from '@/components/auth/auth-forms';
import { AuthShell } from '@/components/rs/auth-shell';
import { one, type SearchParams } from '@/components/ui/pagination';
import { safeRedirect } from '@/lib/auth/redirect';
import { getCurrentUser } from '@/lib/auth/session';
import { SITE_NAME } from '@/lib/env';
import { buildMetadata } from '@/lib/metadata';
export const metadata = {
  ...buildMetadata({
    title: 'Create your student account',
    description: `Register for your ${SITE_NAME} student account.`,
    path: '/register',
  }),
  robots: { index: false, follow: false },
};
export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const next = one(params.next);
  if (await getCurrentUser()) redirect(safeRedirect(next, '/dashboard'));
  return (
    <AuthShell register>
      <RegisterForm next={next} />
    </AuthShell>
  );
}
