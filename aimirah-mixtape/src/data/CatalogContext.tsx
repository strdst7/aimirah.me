import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { CatalogItem, ComponentTypePlural } from '../types/catalog';
import { ALL_TYPES, fetchCatalogIndex, groupByType, lookupCatalogItem } from './catalog';

export type CatalogStatus = 'loading' | 'ready' | 'error';

export interface CatalogContextValue {
  status: CatalogStatus;
  error: string | null;
  items: CatalogItem[];
  byType: Record<ComponentTypePlural, CatalogItem[]>;
  lookupItem: (nameOrPath: string, preferredType?: ComponentTypePlural) => CatalogItem | undefined;
  reload: () => void;
}

const EMPTY_BY_TYPE = Object.fromEntries(ALL_TYPES.map((t) => [t, []])) as unknown as Record<
  ComponentTypePlural,
  CatalogItem[]
>;

const CatalogContext = createContext<CatalogContextValue | null>(null);

/**
 * Loads /catalog-index.json once on boot (2,130 slim rows, ~1.4 MB raw / 350 kB
 * gzip) instead of inlining the 1.5 MB dataset into the single-file bundle.
 */
export const CatalogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [status, setStatus] = useState<CatalogStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    setError(null);
    fetchCatalogIndex()
      .then((rows) => {
        if (cancelled) return;
        setItems(rows);
        setStatus('ready');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : String(err));
        setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  const value = useMemo<CatalogContextValue>(() => {
    const byType = status === 'ready' ? groupByType(items) : EMPTY_BY_TYPE;
    return {
      status,
      error,
      items,
      byType,
      lookupItem: (nameOrPath, preferredType) => lookupCatalogItem(items, nameOrPath, preferredType),
      reload,
    };
  }, [status, error, items, reload]);

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
};

export function useCatalog(): CatalogContextValue {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog must be used inside <CatalogProvider>');
  return ctx;
}
