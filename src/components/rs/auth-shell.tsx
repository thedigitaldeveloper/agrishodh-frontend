import Image from 'next/image';
import type { ReactNode } from 'react';
import { BRAND } from '@/lib/brand';
export function AuthShell({
  children,
  register = false,
  heading,
  description,
  label,
}: {
  children: ReactNode;
  register?: boolean;
  heading?: string;
  description?: string;
  label?: string;
}) {
  return (
    <div className="rs-auth">
      <div className="rs-container rs-auth-grid">
        <aside className="rs-auth-story">
          <Image
            src="/images/agrishodh/student-life.png"
            fill
            alt="Agriculture students planning their degree and research journey"
            sizes="(max-width:760px) 100vw, 50vw"
            className="rs-cover"
            loading="eager" fetchPriority="high"
          />
          <div>
            <Image
              src={BRAND.logoInverse}
              width={204}
              height={40}
              alt={BRAND.name}
            />
            <span className="rs-eyebrow">Your agriculture admissions space</span>
            <h2>
              Your degree.
              <br />
              Your campus.
              <br />
              <em>Your agricultural future.</em>
            </h2>
            <p>
              Keep your student profile, shortlisted agricultural universities,
              and 1-on-1 counselling sessions together as you plan what comes next.
            </p>
          </div>
        </aside>
        <section className="rs-auth-panel">
          <span className="rs-eyebrow">
            {label || `${BRAND.name} · Student ${register ? 'registration' : 'login'}`}
          </span>
          <h1>{heading || (register ? 'Grow your future in agriculture.' : 'Welcome back.')}</h1>
          <p>
            {description || (register
              ? 'Create your account to manage your student profile and agriculture counselling sessions.'
              : `Sign in to continue your agriculture education journey with ${BRAND.name}.`)}
          </p>
          {children}
        </section>
      </div>
    </div>
  );
}
