import {useEffect, useMemo, useRef, useState} from 'react';
import {useCanvasPreferences} from './canvasPreferences';
import {validatePalette, validateSolidFill, validateSolidColor, type CanvasPalette} from './canvasPalette';
import {validateMotionStyle} from './canvasMotion';
import {validateCelestialMobileScene} from './canvasCelestialMobile';
import {phoneTypeSettings} from './CanvasPhoneReader';
import {
  canvasTypeKey,
  defaultTypeSettings,
  defaultSquareTypeSettings,
  validateTypeSettings,
  validateSquareTypeSettings,
  validatePhoneTypeSettings,
  type CanvasTypeSettings
} from './canvasTypeSettings';
import type {CanvasDesign} from './canvasModel';

function useSetting<T extends string | boolean>(key: string, read: (raw: string | null) => T) {
  const storage = useCanvasPreferences();
  const [initial] = useState(() => storage.getItem(key));
  const [value, setValue] = useState(() => read(initial));
  const saved = useRef(initial);
  useEffect(() => {
    const text = String(value);
    if (storage.readOnly || text === saved.current) return;
    try {
      storage.setItem(key, text);
      saved.current = text;
    } catch {
      /* Keep the session's display controls available. */
    }
  }, [key, storage, value]);
  return [value, setValue] as const;
}

export function useCanvasAppearance(phoneReading: boolean) {
  const [edgeFit, setEdgeFit] = useSetting('qinglan-edge-fit', (value) => value !== 'false');
  const [showStemAddition, setShowStemAddition] = useState(true);
  const [palette, setPalette] = useSetting<CanvasPalette>('qinglan-canvas-palette', (value) =>
    value === null && !phoneReading ? 'solid' : validatePalette(value)
  );
  const [solidFill, setSolidFill] = useSetting('qinglan-solid-fill', validateSolidFill);
  const [solidColor, setSolidColor] = useSetting('qinglan-solid-color', validateSolidColor);
  const [mobileCelestialScene, setMobileCelestialScene] = useSetting(
    'qinglan-celestial-mobile-scene',
    validateCelestialMobileScene
  );
  const [motionStyle, setMotionStyle] = useSetting('qinglan-canvas-motion-style', validateMotionStyle);
  const [emojiEnabled, setEmojiEnabled] = useSetting('qinglan-canvas-emoji', (value) => value === 'true');
  const [showZodiac, setShowZodiac] = useSetting('qinglan-zodiac-labels', (value) => value !== 'false');
  const [showStemTitles, setShowStemTitles] = useSetting('qinglan-stem-titles', (value) => value === 'true');
  const [typePanelOpen, setTypePanelOpen] = useState(false);
  useEffect(() => {
    if (palette !== 'celestial') return;
    const narrow = matchMedia('(max-width:780px)'),
      collapse = () => {
        if (narrow.matches) setTypePanelOpen(false);
      };
    collapse();
    narrow.addEventListener('change', collapse);
    return () => narrow.removeEventListener('change', collapse);
  }, [palette]);
  return {
    palette,
    setPalette,
    edgeFit,
    setEdgeFit,
    solidFill,
    setSolidFill,
    solidColor,
    setSolidColor,
    mobileCelestialScene,
    setMobileCelestialScene,
    motionStyle,
    setMotionStyle,
    emojiEnabled,
    setEmojiEnabled,
    showStemAddition,
    setShowStemAddition,
    showZodiac,
    setShowZodiac,
    showStemTitles,
    setShowStemTitles,
    typePanelOpen,
    setTypePanelOpen
  };
}

function useTypePreference(
  key: ReturnType<typeof canvasTypeKey>,
  defaults: CanvasTypeSettings,
  validate: (value: unknown) => CanvasTypeSettings
) {
  const storage = useCanvasPreferences();
  const [value, setValue] = useState(() => {
    try {
      return validate(JSON.parse(storage.getItem(key) || 'null'));
    } catch {
      return {...defaults};
    }
  });
  // Changing the mobile shape should not modify a different shape's saved type.
  const saved = useRef(value);
  useEffect(() => {
    if (storage.readOnly || saved.current === value) return;
    try {
      storage.setItem(key, JSON.stringify(value));
      saved.current = value;
    } catch {}
  }, [key, value, storage]);
  return {value, setValue, defaults};
}

export function useCanvasTypography(phoneReading: boolean, shape: CanvasDesign['shape']) {
  const typePreferences = {
    'qinglan-canvas-type': useTypePreference('qinglan-canvas-type', defaultTypeSettings, validateTypeSettings),
    'qinglan-square-type': useTypePreference('qinglan-square-type', defaultSquareTypeSettings, validateSquareTypeSettings),
    'qinglan-phone-type': useTypePreference('qinglan-phone-type', phoneTypeSettings, (value) =>
      validatePhoneTypeSettings(value, phoneTypeSettings)
    )
  };
  const {
    value: storedType,
    setValue: setTypeSettings,
    defaults
  } = typePreferences[canvasTypeKey(phoneReading, shape === 'square')];
  const typeSettings = useMemo(
    () => (phoneReading ? validatePhoneTypeSettings(storedType, phoneTypeSettings, shape) : storedType),
    [storedType, phoneReading, shape]
  );
  return {typeSettings, setTypeSettings, resetTypeSettings: () => setTypeSettings({...defaults})};
}
