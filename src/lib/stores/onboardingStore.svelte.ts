const ONBOARDING_STORAGE_KEY = 'lucille_onboarding_v1';

export interface TourStep {
  id: string;
  title: string;
  body: string;
  selector: string;
}

export const TOUR_STEPS: TourStep[] = [
  {
    id: 'welcome',
    title: 'Welcome to Lucille',
    body: 'Your active progression is loaded right on the canvas. Click any chord card to select it, or use Left/Right arrow keys to move across measures.',
    selector: '[data-tour="voicing-switcher"]'
  },
  {
    id: 'search',
    title: 'Search Chords & Standard Songs',
    body: 'Press Cmd/Ctrl+K or "/" anytime to insert a chord symbol or generate a full playable chart from the offline song catalog.',
    selector: '[data-tour="chord-search"]'
  },
  {
    id: 'voicing',
    title: 'Switch Voicings & Auto Voice-Lead',
    body: 'Use < 1/N > on any card to step through open, barre, or jazz shapes. Lock favorite shapes with the padlock so Auto Voice-Lead keeps them intact.',
    selector: '[data-tour="voicing-switcher"]'
  },
  {
    id: 'parser',
    title: 'Paste Chord Sheets & Lyrics',
    body: 'Open the Parser drawer to paste raw chord charts or lyrics. Lucille detects sections, barlines, and repeats 100% offline.',
    selector: '[data-tour="parser-drawer"]'
  },
  {
    id: 'transport',
    title: 'Audition with Built-in Guitar Audio',
    body: 'Press Space or Play in the bottom transport bar to hear your chart with Karplus-Strong guitar synthesis, count-in, and groove presets.',
    selector: '[data-tour="transport-play"]'
  },
  {
    id: 'locale',
    title: 'Language & Note-Naming Systems',
    body: 'Switch between Anglo (C D E), Solfege (Do Ré Mi), and German (H / B) chord notation without altering your saved JSON files.',
    selector: '[data-tour="locale-switcher"]'
  },
  {
    id: 'theme',
    title: 'Themes & Offline Saving',
    body: 'Choose Light, Dark, Warm Paper, or Midnight Stage themes. All charts save automatically on-device with zero sign-up required.',
    selector: '[data-tour="theme-switcher"]'
  }
];

function readCompletedFlag(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return localStorage.getItem(ONBOARDING_STORAGE_KEY) === 'completed';
  } catch {
    return false;
  }
}

function createOnboardingStore() {
  let completed = $state(readCompletedFlag());
  let isActive = $state(!readCompletedFlag());
  let stepIndex = $state(0);

  const currentStep = $derived(TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0]);
  const totalSteps = TOUR_STEPS.length;

  function markDone() {
    isActive = false;
    completed = true;
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(ONBOARDING_STORAGE_KEY, 'completed');
      } catch {
        // Ignore
      }
    }
  }

  function nextStep() {
    if (stepIndex < totalSteps - 1) {
      stepIndex++;
    } else {
      markDone();
    }
  }

  function prevStep() {
    if (stepIndex > 0) {
      stepIndex--;
    }
  }

  function skipTour() {
    markDone();
  }

  function restartTour() {
    stepIndex = 0;
    isActive = true;
  }

  return {
    get isActive() { return isActive; },
    get completed() { return completed; },
    get stepIndex() { return stepIndex; },
    get totalSteps() { return totalSteps; },
    get currentStep() { return currentStep; },
    nextStep,
    prevStep,
    skipTour,
    restartTour
  };
}

export const onboardingStore = createOnboardingStore();
