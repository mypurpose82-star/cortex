import { useCallback, useRef, useEffect } from 'react';
import { Howl } from 'howler';

type SoundType = 'success' | 'error' | 'click' | 'levelUp' | 'gameStart' | 'gameEnd';

// Web Audio API synthesized sounds (no external files needed)
const createOscillatorSound = (
  frequency: number,
  duration: number,
  type: OscillatorType = 'sine',
  gain: number = 0.3
): Howl => {
  // Create a short beep sound using base64 encoded WAV
  // This is a simple placeholder - in production, use actual sound files
  const audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();

  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gainNode.gain.value = gain;

  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);

  // Return a dummy Howl that triggers the oscillator
  return {
    play: () => {
      const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gn = ctx.createGain();

      osc.type = type;
      osc.frequency.value = frequency;
      gn.gain.value = gain;
      gn.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration / 1000);

      osc.connect(gn);
      gn.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + duration / 1000);

      return 0;
    },
    stop: () => {},
    volume: () => 0,
  } as unknown as Howl;
};

const soundConfigs: Record<SoundType, () => Howl> = {
  success: () => createOscillatorSound(880, 150, 'sine', 0.2),
  error: () => createOscillatorSound(220, 200, 'sawtooth', 0.15),
  click: () => createOscillatorSound(600, 50, 'sine', 0.1),
  levelUp: () => createOscillatorSound(1200, 300, 'sine', 0.25),
  gameStart: () => createOscillatorSound(440, 200, 'sine', 0.2),
  gameEnd: () => createOscillatorSound(330, 400, 'triangle', 0.2),
};

export function useSound() {
  const soundsRef = useRef<Map<SoundType, Howl>>(new Map());
  const enabledRef = useRef(true);

  useEffect(() => {
    // Initialize sounds lazily on first use
    return () => {
      soundsRef.current.forEach((sound) => sound.stop());
      soundsRef.current.clear();
    };
  }, []);

  const play = useCallback((type: SoundType) => {
    if (!enabledRef.current) return;

    try {
      // Create sound on demand
      if (!soundsRef.current.has(type)) {
        soundsRef.current.set(type, soundConfigs[type]());
      }

      const sound = soundsRef.current.get(type);
      sound?.play();
    } catch {
      // Silently fail if audio context isn't available
      console.log('Audio not available');
    }
  }, []);

  const setEnabled = useCallback((enabled: boolean) => {
    enabledRef.current = enabled;
  }, []);

  const playSuccess = useCallback(() => play('success'), [play]);
  const playError = useCallback(() => play('error'), [play]);
  const playClick = useCallback(() => play('click'), [play]);
  const playLevelUp = useCallback(() => play('levelUp'), [play]);
  const playGameStart = useCallback(() => play('gameStart'), [play]);
  const playGameEnd = useCallback(() => play('gameEnd'), [play]);

  return {
    play,
    setEnabled,
    playSuccess,
    playError,
    playClick,
    playLevelUp,
    playGameStart,
    playGameEnd,
  };
}
