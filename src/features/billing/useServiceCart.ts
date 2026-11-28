import { useMemo, useSyncExternalStore } from 'react';
import { useAuthSession } from '../../hooks/useAuthSession';

type Cart = { ids: number[]; pending: [string, number][] };
const empty = '{"ids":[],"pending":[]}';
const changed = 'careerconnect-service-cart';
const fallback = new Map<string, string>();

function subscribe(listener: () => void) {
  window.addEventListener(changed, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(changed, listener);
    window.removeEventListener('storage', listener);
  };
}

function read(key: string | null) {
  if (!key) return empty;
  try { return fallback.get(key) ?? localStorage.getItem(key) ?? empty; }
  catch { return fallback.get(key) ?? empty; }
}

function decode(raw: string): Cart {
  try {
    const cart = JSON.parse(raw);
    const ids: number[] = Array.isArray(cart.ids) ? cart.ids.filter((id: unknown) =>
      typeof id === 'number' && Number.isSafeInteger(id) && id > 0) : [];
    const pending = Array.isArray(cart.pending) ? cart.pending.filter((entry: unknown) =>
      Array.isArray(entry) && typeof entry[0] === 'string' && ids.includes(entry[1])) : [];
    return { ids: [...new Set(ids)], pending };
  } catch { return { ids: [], pending: [] }; }
}

export function useServiceCart() {
  const { userId } = useAuthSession('Employer');
  const key = userId ? `careerconnect.service-cart.${userId}` : null;
  const raw = useSyncExternalStore(subscribe, () => read(key), () => empty);

  return useMemo(() => {
    function update(change: (cart: Cart) => void) {
      if (!key) return;
      const cart = decode(read(key));
      change(cart);
      const value = JSON.stringify(cart);
      if (value === read(key)) return;
      try { localStorage.setItem(key, value); fallback.delete(key); }
      catch { fallback.set(key, value); }
      window.dispatchEvent(new Event(changed));
    }

    return {
      ids: decode(raw).ids,
      add(id: number) {
        update(cart => { if (!cart.ids.includes(id)) cart.ids.push(id); });
      },
      remove(id: number) {
        update(cart => {
          cart.ids = cart.ids.filter(item => item !== id);
          cart.pending = cart.pending.filter(([, packageId]) => packageId !== id);
        });
      },
      recordCheckout(reference: string, id: number) {
        update(cart => {
          const entry: [string, number] = [reference, id];
          cart.pending = [...cart.pending.filter(([ref]) => ref !== reference), entry].slice(-20);
        });
      },
      settle(reference: string, status: string) {
        update(cart => {
          const item = cart.pending.find(([ref]) => ref === reference);
          if (!item || (status !== 'SUCCESS' && status !== 'FAILED')) return;
          cart.pending = cart.pending.filter(([ref, id]) => ref !== reference && (status !== 'SUCCESS' || id !== item[1]));
          if (status === 'SUCCESS') cart.ids = cart.ids.filter(id => id !== item[1]);
        });
      },
    };
  }, [key, raw]);
}
