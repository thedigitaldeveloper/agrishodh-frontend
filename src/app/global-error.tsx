'use client';

import { useEffect } from 'react';

import { BRAND } from '@/lib/brand';

/**
 * Root-level fallback rendered when the root layout itself throws.
 * Must define its own <html> and <body> and use self-contained styling so it
 * remains legible even if global stylesheets fail to load.
 */
export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error('[global-error]', error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: '100dvh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          background: 'linear-gradient(180deg, #E9F2EC 0%, #FFFFFF 55%, #E9F2EC 100%)',
          color: BRAND.text,
          fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        }}
      >
        <title>Something went wrong | Agrishodh</title>
        <main
          style={{
            width: '100%',
            maxWidth: '480px',
            background: '#FFFFFF',
            border: '1px solid #D4E2D9',
            borderRadius: '20px',
            padding: '36px 28px',
            textAlign: 'center',
            boxShadow: '0 12px 32px rgba(18, 75, 59, 0.08)',
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: BRAND.primary,
            }}
          >
            {BRAND.name}
          </p>
          <h1
            style={{
              margin: '12px 0 0',
              fontSize: '24px',
              fontWeight: 700,
              lineHeight: 1.25,
              color: '#0E3C2F',
            }}
          >
            We hit an unexpected problem
          </h1>
          <p
            style={{
              margin: '12px 0 0',
              fontSize: '15px',
              lineHeight: 1.6,
              color: '#4D6458',
            }}
          >
            The page could not be displayed right now. Please try again or return to the homepage.
          </p>
          {error.digest ? (
            <p
              style={{
                display: 'inline-block',
                margin: '16px 0 0',
                padding: '4px 12px',
                borderRadius: '999px',
                border: '1px solid #D4E2D9',
                background: '#F7FAF8',
                fontFamily: 'monospace',
                fontSize: '12px',
                color: '#374F43',
              }}
            >
              Reference: {error.digest}
            </p>
          ) : null}
          <div
            style={{
              marginTop: '24px',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: '12px',
            }}
          >
            <button
              type="button"
              onClick={() => retry()}
              style={{
                minHeight: '42px',
                padding: '10px 20px',
                borderRadius: '8px',
                border: `1px solid ${BRAND.primary}`,
                background: BRAND.primary,
                color: '#FFFFFF',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Try again
            </button>
            {/* Full navigation recovers cleanly when the root layout has failed. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                minHeight: '42px',
                padding: '10px 20px',
                borderRadius: '8px',
                border: '1px solid #BED2C5',
                background: '#FFFFFF',
                color: BRAND.text,
                fontSize: '14px',
                fontWeight: 600,
                textDecoration: 'none',
              }}
            >
              Go to homepage
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
