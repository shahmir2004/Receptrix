/**
 * Lemon.js overlay checkout.
 *
 * Lemon Squeezy is our Merchant of Record, so the card fields themselves have to be
 * their iframe - that is what keeps us out of PCI scope and off the hook for US sales
 * tax registration. The overlay is the most control available short of leaving them:
 * the client never leaves the dashboard, our chrome stays visible behind the modal,
 * and we own the entire before/after flow.
 */

const LEMON_JS_SRC = 'https://assets.lemonsqueezy.com/lemon.js';

type LemonEvent = { event?: string };

interface LemonSqueezyGlobal {
  Setup: (options: { eventHandler: (event: LemonEvent) => void }) => void;
  Url: { Open: (url: string) => void; Close: () => void };
  Refresh: () => void;
}

declare global {
  interface Window {
    createLemonSqueezy?: () => void;
    LemonSqueezy?: LemonSqueezyGlobal;
  }
}

let loader: Promise<LemonSqueezyGlobal> | null = null;

function loadLemonJs(): Promise<LemonSqueezyGlobal> {
  if (loader) return loader;

  loader = new Promise<LemonSqueezyGlobal>((resolve, reject) => {
    if (window.LemonSqueezy) {
      resolve(window.LemonSqueezy);
      return;
    }

    const existing = document.querySelector<HTMLScriptElement>(`script[src="${LEMON_JS_SRC}"]`);
    const script = existing ?? document.createElement('script');

    const onReady = () => {
      try {
        window.createLemonSqueezy?.();
      } catch {
        /* createLemonSqueezy is idempotent in practice; ignore a double call */
      }
      if (window.LemonSqueezy) resolve(window.LemonSqueezy);
      else reject(new Error('Lemon.js loaded but did not initialise.'));
    };

    script.addEventListener('load', onReady, { once: true });
    script.addEventListener(
      'error',
      () => {
        loader = null; // allow a retry after a transient network failure
        reject(new Error('Could not reach the payment provider. Check your connection.'));
      },
      { once: true }
    );

    if (!existing) {
      script.src = LEMON_JS_SRC;
      script.defer = true;
      document.head.appendChild(script);
    } else if (window.LemonSqueezy) {
      onReady();
    }
  });

  return loader;
}

export type CheckoutOutcome = 'success' | 'closed';

/**
 * Open a checkout as an overlay. Resolves 'success' once Lemon Squeezy confirms
 * payment, or 'closed' if the client dismissed the modal.
 *
 * Success here means the *client* finished paying. It does not mean our webhook has
 * landed yet, so the caller must still poll for entitlement rather than assuming the
 * subscription is live.
 */
export async function openCheckoutOverlay(checkoutUrl: string): Promise<CheckoutOutcome> {
  const lemon = await loadLemonJs();

  return new Promise<CheckoutOutcome>((resolve) => {
    let settled = false;
    const finish = (outcome: CheckoutOutcome) => {
      if (settled) return;
      settled = true;
      resolve(outcome);
    };

    lemon.Setup({
      eventHandler: (event) => {
        if (event?.event === 'Checkout.Success') finish('success');
        // Lemon.js emits a close event when the client dismisses the modal. The exact
        // name has changed across versions, so match on the suffix rather than pin it.
        else if (typeof event?.event === 'string' && event.event.endsWith('.Closed')) finish('closed');
      },
    });

    // embed=1 is what makes the URL render inside the overlay rather than as a
    // full page. The backend already sets checkout_options.embed, this is a belt
    // for checkout URLs created elsewhere.
    const url = checkoutUrl.includes('embed=') ? checkoutUrl : `${checkoutUrl}${checkoutUrl.includes('?') ? '&' : '?'}embed=1`;
    lemon.Url.Open(url);
  });
}

/** Preload Lemon.js so the first click opens instantly. Safe to call repeatedly. */
export function preloadCheckout(): void {
  void loadLemonJs().catch(() => {
    /* preload is best-effort; the click path surfaces the real error */
  });
}
