import { useEffect, useState } from 'react';

const CURRENT_USER_KEY = 'pt_auth_current';

export function isGuestUser(): boolean {
  if (typeof document !== 'undefined' && document.body.classList.contains('is-guest-mode')) {
    return true;
  }
  try {
    return !localStorage.getItem(CURRENT_USER_KEY);
  } catch {
    return true;
  }
}

export function useGuestMode(): boolean {
  const [isGuest, setIsGuest] = useState<boolean>(() => isGuestUser());

  useEffect(() => {
    const sync = () => setIsGuest(isGuestUser());
    window.addEventListener('pt-auth-change', sync);
    window.addEventListener('storage', sync);
    sync();
    return () => {
      window.removeEventListener('pt-auth-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return isGuest;
}

export function requireMemberFeature(featureLabel: string): boolean {
  if (!isGuestUser()) return true;
  window.dispatchEvent(
    new CustomEvent('pt-guest-lock', { detail: { featureLabel } })
  );
  return false;
}

export function openLoginFromGuest(): void {
  window.dispatchEvent(new Event('pt-open-login'));
}

export function openAiTutor(subject?: 'math' | 'physics' | 'chemistry' | 'general', prompt?: string): void {
  window.dispatchEvent(
    new CustomEvent('pt-open-ai-tutor', { detail: { subject, prompt } })
  );
}
