export type SfxType =
  | 'place-success'
  | 'place-fail'
  | 'remove'
  | 'judge'
  | 'reward'
  | 'shutter'
  | 'tick';

class AudioManager {
  private muted = false;
  private volume = 0.5;
  private ctx: AudioContext | null = null;
  private bgm: HTMLAudioElement | null = null;

  private unlockListenerAttached = false;

  startBgm(): void {
    if (typeof window === 'undefined') return;
    if (!this.bgm) {
      this.bgm = new Audio('/DJ Williams - We Wish You A Merry Christmas.mp3');
      this.bgm.loop = true;
      this.bgm.volume = this.volume * 0.45;
      this.bgm.muted = this.muted;
    }
    if (this.bgm.paused) {
      this.bgm.play().catch(() => {
        if (this.unlockListenerAttached) return;
        this.unlockListenerAttached = true;
        const unlock = () => {
          this.unlockListenerAttached = false;
          window.removeEventListener('pointerdown', unlock, true);
          window.removeEventListener('keydown', unlock, true);
          if (this.bgm && this.bgm.paused) {
            void this.bgm.play().catch(() => {});
          }
        };
        window.addEventListener('pointerdown', unlock, true);
        window.addEventListener('keydown', unlock, true);
      });
    }
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.bgm) {
      this.bgm.muted = muted;
    }
  }

  getVolume(): number {
    return this.volume;
  }

  setVolume(volume: number): void {
    this.volume = Math.min(1, Math.max(0, volume));
    if (this.bgm) {
      this.bgm.volume = this.volume * 0.45;
    }
  }

  /**
   * 효과음 재생 (추후 public/audio/*.mp3 교체 가능, 현재는 Web Audio 비프 placeholder)
   */
  playSfx(type: SfxType): void {
    if (this.muted || this.volume <= 0) return;
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const freqMap: Record<SfxType, number> = {
        'place-success': 520,
        'place-fail': 200,
        remove: 300,
        judge: 660,
        reward: 880,
        shutter: 1200,
        tick: 950,
      };
      if (type === 'tick') {
        const now = ctx.currentTime;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1400, now);
        osc.frequency.exponentialRampToValueAtTime(320, now + 0.025);
        gain.gain.setValueAtTime(this.volume * 0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.03);
        return;
      }

      osc.frequency.value = freqMap[type];
      gain.gain.value = this.volume * 0.12;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } catch {
      // 브라우저 자동재생 정책 등으로 실패 시 무시
    }
  }
}

export const audioManager = new AudioManager();
