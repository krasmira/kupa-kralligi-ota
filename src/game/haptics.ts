import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { Capacitor } from '@capacitor/core';

class HapticsService {
  private enabled = true;

  setEnabled(value: boolean): void {
    this.enabled = value;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  private canWebVibrate(): boolean {
    if (typeof navigator === 'undefined' || !('vibrate' in navigator)) return false;
    const ua = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
    return ua ? ua.hasBeenActive : true;
  }

  async light(): Promise<void> {
    if (!this.enabled) return;
    if (Capacitor.isNativePlatform()) {
      await Haptics.impact({ style: ImpactStyle.Light }).catch(() => undefined);
    } else if (this.canWebVibrate()) {
      navigator.vibrate(10);
    }
  }

  async medium(): Promise<void> {
    if (!this.enabled) return;
    if (Capacitor.isNativePlatform()) {
      await Haptics.impact({ style: ImpactStyle.Medium }).catch(() => undefined);
    } else if (this.canWebVibrate()) {
      navigator.vibrate(22);
    }
  }

  async heavy(): Promise<void> {
    if (!this.enabled) return;
    if (Capacitor.isNativePlatform()) {
      await Haptics.impact({ style: ImpactStyle.Heavy }).catch(() => undefined);
    } else if (this.canWebVibrate()) {
      navigator.vibrate([24, 24, 38]);
    }
  }

  async success(): Promise<void> {
    if (!this.enabled) return;
    if (Capacitor.isNativePlatform()) {
      await Haptics.notification({ type: NotificationType.Success }).catch(() => undefined);
    } else if (this.canWebVibrate()) {
      navigator.vibrate([16, 30, 26]);
    }
  }
}

export const haptics = new HapticsService();
