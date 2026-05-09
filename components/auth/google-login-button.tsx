'use client';

import { useState } from 'react';
import { createSupabaseBrowserClient, hasSupabaseEnv } from '@/lib/supabase/client';

type GoogleLoginButtonProps = {
  redirectPath: string;
  label?: string;
  className?: string;
};

export function GoogleLoginButton({ redirectPath, label = 'Continuar com Google', className = '' }: GoogleLoginButtonProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin() {
    if (!hasSupabaseEnv()) {
      setError('Configure o Supabase para ativar o login Google.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      const supabase = createSupabaseBrowserClient();
      const origin = window.location.origin;
      const callbackUrl = `${origin}/auth/callback?next=${encodeURIComponent(redirectPath)}`;
      await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: callbackUrl },
      });
    } catch (err) {
      setLoading(false);
      setError(err instanceof Error ? err.message : 'Não foi possível iniciar o login.');
    }
  }

  return (
    <div className="field-grid">
      <button type="button" className={`btn btn-primary ${className}`.trim()} onClick={handleLogin} disabled={loading}>
        {loading ? 'Abrindo Google...' : label}
      </button>
      {error ? <div className="notice error">{error}</div> : null}
    </div>
  );
}
