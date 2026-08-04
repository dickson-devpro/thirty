/**
 * Whether onboarding still needs to run, held in React state (not just
 * AsyncStorage) so app/_layout.tsx's Stack.Protected guard can react
 * immediately when the last onboarding screen finishes — no restart, no
 * imperative navigation into the tabs.
 */

import { createContext, ReactNode, useContext, useEffect, useState } from "react";

import { getSettings, saveSettings } from "@/lib/settings";

interface OnboardingContextValue {
  /** False until settings have been read once — see app/_layout.tsx, which stays on the splash screen until this is true. */
  ready: boolean;
  needsOnboarding: boolean;
  /** Called by the last onboarding screen (Reminders). */
  completeOnboarding: () => Promise<void>;
  /** Hidden dev affordance — see app/(tabs)/settings.tsx. */
  resetOnboarding: () => Promise<void>;
}

const OnboardingContext = createContext<OnboardingContextValue | null>(null);

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);

  useEffect(() => {
    getSettings().then((settings) => {
      setNeedsOnboarding(!settings.onboardingComplete);
      setReady(true);
    });
  }, []);

  const completeOnboarding = async () => {
    const settings = await getSettings();
    await saveSettings({ ...settings, onboardingComplete: true });
    setNeedsOnboarding(false);
  };

  const resetOnboarding = async () => {
    const settings = await getSettings();
    await saveSettings({ ...settings, onboardingComplete: false });
    setNeedsOnboarding(true);
  };

  return (
    <OnboardingContext.Provider value={{ ready, needsOnboarding, completeOnboarding, resetOnboarding }}>
      {children}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding(): OnboardingContextValue {
  const ctx = useContext(OnboardingContext);
  if (!ctx) throw new Error("useOnboarding must be used within OnboardingProvider");
  return ctx;
}
