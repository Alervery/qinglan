import {useEffect, useRef, useState} from 'react';
import {canvasDisplayUrl} from './canvasDisplayMode';
import {useCanvasPreferences} from './canvasPreferences';
import type {MobileCanvasSection} from './MobileCanvasNavigation';

/** One navigation state controls the active overlay, keyboard and browser Back. */
export function useMobileCanvas(phoneReading: boolean, onDisplay?: (mobile: boolean) => void) {
  const storage = useCanvasPreferences();
  const [narrow, setNarrow] = useState(() => matchMedia('(max-width:700px)').matches);
  const [outerLabels, setOuterLabels] = useState<'auto' | 'on' | 'off'>(() => {
    const v = storage.getItem('qinglan-outer-labels');
    return v === 'on' || v === 'off' ? v : 'auto';
  });
  const [readingPalace, setReadingPalace] = useState(9);
  const [appLearning, setAppLearning] = useState(false);
  const [mobileSection, setMobileSection] = useState<MobileCanvasSection>(() =>
    phoneReading && new URLSearchParams(location.search).get('section') === 'calendar' ? 'calendar' : 'compass'
  );
  const [mobileAskOpen, setMobileAskOpen] = useState(false);
  const [uprightChat, setUprightChat] = useState(false);
  const [mobileLightHost, setMobileLightHost] = useState<HTMLDivElement | null>(null);
  const [uprightLightHost, setUprightLightHost] = useState<HTMLDivElement | null>(null);
  const calendarNext = useRef<MobileCanvasSection>('compass');

  useEffect(() => {
    if (!onDisplay) return;
    window.history.replaceState(window.history.state, '', canvasDisplayUrl(location.href, phoneReading ? 'mobile' : 'desktop'));
  }, [phoneReading, onDisplay]);
  useEffect(() => {
    if (!phoneReading) return;
    const media = matchMedia('(max-width:700px)'),
      update = () => setNarrow(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [phoneReading]);
  useEffect(() => {
    if (!phoneReading || outerLabels === 'auto') return;
    try {
      storage.setItem('qinglan-outer-labels', outerLabels);
    } catch {}
  }, [storage, phoneReading, outerLabels]);

  const select = (section: MobileCanvasSection) => {
    setMobileSection(section);
    setMobileAskOpen(false);
    setUprightChat(false);
  };
  const openMobileSection = (section: MobileCanvasSection) => {
    if (mobileSection === 'calendar' && section !== 'calendar' && window.history.state?.qinglanCalendar) {
      calendarNext.current = section;
      window.history.back();
      return;
    }
    select(section);
  };
  const chooseAppPalace = (id: number) => {
    setReadingPalace(id);
    openMobileSection('palaces');
  };
  const openMobileAsk = (open: boolean) => {
    setMobileAskOpen(open);
    if (open) setMobileSection('compass');
    else setUprightChat(false);
  };

  useEffect(() => {
    if (!phoneReading) return;
    if (mobileSection === 'calendar' && !window.history.state?.qinglanCalendar) {
      const url = new URL(location.href);
      url.searchParams.delete('section');
      url.hash = '';
      window.history.replaceState(window.history.state, '', url);
      url.searchParams.set('section', 'calendar');
      window.history.pushState({...window.history.state, qinglanCalendar: true}, '', url);
    }
    const back = () => {
      const next = new URLSearchParams(location.search).get('section') === 'calendar' ? 'calendar' : calendarNext.current;
      calendarNext.current = 'compass';
      select(next);
    };
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, [phoneReading, mobileSection]);

  useEffect(() => {
    if (!phoneReading) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const resizeApp = () => {
      const height = window.visualViewport?.height || innerHeight;
      document.documentElement.style.setProperty('--qinglan-app-height', height + 'px');
      document.documentElement.dataset.qinglanTyping = String(
        height < innerHeight * 0.8 && !!document.activeElement?.matches('input,textarea')
      );
    };
    resizeApp();
    window.visualViewport?.addEventListener('resize', resizeApp);
    document.addEventListener('focusin', resizeApp);
    document.addEventListener('focusout', resizeApp);
    return () => {
      document.body.style.overflow = before;
      window.visualViewport?.removeEventListener('resize', resizeApp);
      document.removeEventListener('focusin', resizeApp);
      document.removeEventListener('focusout', resizeApp);
      delete document.documentElement.dataset.qinglanTyping;
      document.documentElement.style.removeProperty('--qinglan-app-height');
    };
  }, [phoneReading]);

  useEffect(() => {
    if (!phoneReading || mobileSection === 'calendar') return;
    const exit = (event: KeyboardEvent) => {
      if (
        event.key !== 'Escape' ||
        event.defaultPrevented ||
        document.querySelector('dialog[open],.canvas-word-card,.upright-dictionary')
      )
        return;
      if (appLearning) setAppLearning(false);
      else if (mobileAskOpen || mobileSection !== 'compass') select('compass');
      else onDisplay?.(false);
    };
    window.addEventListener('keydown', exit);
    return () => window.removeEventListener('keydown', exit);
  }, [phoneReading, mobileSection, mobileAskOpen, appLearning, onDisplay]);

  return {
    appLearning,
    setAppLearning,
    mobileSection,
    openMobileSection,
    appSettings: phoneReading && mobileSection === 'settings',
    readingPalace,
    chooseAppPalace,
    readerVisible: phoneReading && mobileSection === 'palaces',
    showOuterLabels: outerLabels === 'on' || (outerLabels === 'auto' && narrow),
    setOuterLabels,
    openMobileAsk,
    mobileAskOpen,
    uprightChat,
    setUprightChat,
    mobileLightHost,
    setMobileLightHost,
    uprightLightHost,
    setUprightLightHost
  };
}
