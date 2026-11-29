/**
 * Production-Ready Rewarded Video Ad Bridge for Kupa Krallığı (Cup Kingdom)
 *
 * - Native Android / iOS (Capacitor): Automatically calls `@capacitor-community/admob`
 *   when installed & configured with your real Google AdMob Rewarded Ad Unit IDs below.
 * - Web / Dev Preview: Runs a realistic 5-second Rewarded Ad player modal so you can
 *   test the exact user experience (watch to completion -> earn reward; early exit -> no reward).
 */

export const AD_CONFIG = {
  // Replace with your real Google AdMob Rewarded Ad Unit IDs before Play Store / App Store release!
  androidRewardedId: 'ca-app-pub-3940256099942544/5224354917', // Official Google Test Rewarded ID
  iosRewardedId: 'ca-app-pub-3940256099942544/1712485313', // Official Google Test Rewarded ID
  isTesting: true,
};

export type AdPlacement = 'shop_get_all' | 'shop_card' | 'revive' | 'reward_tv';

interface NativeAdMobPlugin {
  prepareRewardVideoAd(opts: { adId: string; isTesting?: boolean }): Promise<void>;
  showRewardVideoAd(): Promise<{ type: string; amount: number } | undefined>;
}

function getNativeAdMob(): NativeAdMobPlugin | null {
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean; Plugins?: { AdMob?: NativeAdMobPlugin } } })
    .Capacitor;
  if (cap?.isNativePlatform?.() && cap.Plugins?.AdMob) {
    return cap.Plugins.AdMob;
  }
  return null;
}

class RewardedAdManager {
  private active = false;

  async showRewardedAd(placement: AdPlacement, lang: 'tr' | 'en'): Promise<boolean> {
    if (this.active) return false;
    this.active = true;

    try {
      const nativeAdMob = getNativeAdMob();
      if (nativeAdMob) {
        const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
        const adId = isIOS ? AD_CONFIG.iosRewardedId : AD_CONFIG.androidRewardedId;
        await nativeAdMob.prepareRewardVideoAd({ adId, isTesting: AD_CONFIG.isTesting });
        const reward = await nativeAdMob.showRewardVideoAd();
        return Boolean(reward && reward.amount > 0);
      }

      // Web Preview Interactive Rewarded Ad Simulation (5 seconds)
      return await this.runWebRewardedAdModal(placement, lang);
    } catch {
      return false;
    } finally {
      this.active = false;
    }
  }

  private runWebRewardedAdModal(placement: AdPlacement, lang: 'tr' | 'en'): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
      const dlg = document.getElementById('rewardedAdDialog') as HTMLDialogElement | null;
      const timerText = document.getElementById('adTimerText');
      const fillEl = document.getElementById('adProgressFill');
      const skipBtn = document.getElementById('adCloseBtn') as HTMLButtonElement | null;
      const claimBtn = document.getElementById('adClaimBtn') as HTMLButtonElement | null;
      const titleEl = document.getElementById('adTitle');
      const subEl = document.getElementById('adSub');

      if (!dlg || !timerText || !fillEl || !skipBtn || !claimBtn) {
        resolve(true);
        return;
      }

      const TOTAL_SEC = 5;
      let left = TOTAL_SEC;
      let finished = false;
      const isRevive = placement === 'revive';
      const isRewardTv = placement === 'reward_tv';
      const isOneCard = placement === 'shop_card';

      if (titleEl) {
        titleEl.textContent = isRewardTv
          ? lang === 'tr'
            ? 'ÖDÜL TV — REKLAM'
            : 'REWARD TV — AD'
          : lang === 'tr'
            ? 'ÖDÜLLÜ REKLAM'
            : 'REWARDED AD';
      }
      if (subEl) {
        subEl.textContent = isRevive
          ? lang === 'tr'
            ? 'Tam Canla Kaldığın Yerden Devam Etmek İçin Reklamı İzle!'
            : 'Watch the ad to Revive with Full HP right where you fell!'
          : isRewardTv
            ? lang === 'tr'
              ? 'Günlük Altın ve Elmas Ödülünü Kazanmak İçin Reklamı İzle!'
              : 'Watch the ad to claim your daily Gold & Gems reward!'
            : isOneCard
              ? lang === 'tr'
                ? 'Seçtiğin Yetenek Kartını Ücretsiz Almak İçin Reklamı İzle!'
                : 'Watch the ad to get the chosen Skill Card for free!'
              : lang === 'tr'
                ? '3 Yetenek Kartının Tamamını Kazanmak İçin Reklamı İzle!'
                : 'Watch the ad to unlock ALL 3 Skill Cards!';
      }
      skipBtn.textContent = lang === 'tr' ? 'Kapat (Ödül Yok)' : 'Close (No Reward)';
      claimBtn.textContent = isRevive
        ? lang === 'tr'
          ? 'CANLAN & DEVAM ET!'
          : 'REVIVE & CONTINUE!'
        : isRewardTv
          ? lang === 'tr'
            ? 'ÖDÜLÜ AL!'
            : 'CLAIM REWARD!'
          : isOneCard
            ? lang === 'tr'
              ? 'KARTI AL!'
              : 'CLAIM CARD!'
            : lang === 'tr'
              ? '3 KARTI AL!'
              : 'CLAIM ALL 3!';
      claimBtn.hidden = true;
      claimBtn.disabled = true;
      skipBtn.hidden = false;

      const updateUi = () => {
        timerText.textContent =
          left > 0
            ? lang === 'tr'
              ? `Ödül için ${left} sn...`
              : `Reward in ${left}s...`
            : lang === 'tr'
              ? 'Ödül Hazır! ✓'
              : 'Reward Ready! ✓';
        const pct = Math.min(100, ((TOTAL_SEC - left) / TOTAL_SEC) * 100);
        fillEl.style.width = `${pct}%`;
      };
      updateUi();

      let intervalId: number | null = null;

      const cleanup = (rewarded: boolean) => {
        if (intervalId !== null) window.clearInterval(intervalId);
        skipBtn.removeEventListener('click', onCancel);
        claimBtn.removeEventListener('click', onClaim);
        dlg.removeEventListener('cancel', onDialogCancel);
        if (dlg.open) dlg.close();
        resolve(rewarded);
      };

      const onCancel = () => cleanup(false);
      const onClaim = () => cleanup(true);
      const onDialogCancel = (e: Event) => {
        e.preventDefault();
        if (finished) cleanup(true);
      };

      skipBtn.addEventListener('click', onCancel);
      claimBtn.addEventListener('click', onClaim);
      dlg.addEventListener('cancel', onDialogCancel);

      if (!dlg.open) dlg.showModal();

      intervalId = window.setInterval(() => {
        left -= 1;
        updateUi();
        if (left <= 0) {
          finished = true;
          if (intervalId !== null) window.clearInterval(intervalId);
          intervalId = null;
          skipBtn.hidden = true;
          claimBtn.hidden = false;
          claimBtn.disabled = false;
        }
      }, 1000);
    });
  }
}

export const rewardedAds = new RewardedAdManager();
