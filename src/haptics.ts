import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

class HapticsHelper {
  private isNative(): boolean {
    return typeof window !== 'undefined' && Boolean((window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.());
  }

  public light(): void {
    if (!this.isNative()) return;
    Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
  }

  public medium(): void {
    if (!this.isNative()) return;
    Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {});
  }

  public heavy(): void {
    if (!this.isNative()) return;
    Haptics.impact({ style: ImpactStyle.Heavy }).catch(() => {});
  }

  public success(): void {
    if (!this.isNative()) return;
    Haptics.notification({ type: NotificationType.Success }).catch(() => {});
  }
}

export const haptics = new HapticsHelper();
