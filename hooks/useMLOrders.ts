import { useState, useCallback, useRef } from 'react';
import type { MLOrdersResponse, MLOrderFull } from '@/types';

interface UseMLOrdersParams {
  limit?: number;
}

interface Paging {
  total: number;
  limit: number;
  offset: number;
  has_next: boolean;
  has_prev: boolean;
  next_cursor?: string;
  prev_cursor?: string;
  current_cursor?: string;
}

interface UseMLOrdersReturn {
  orders: MLOrderFull[];
  paging: Paging | null;
  loading: boolean;
  error: string | null;
  cacheWarning: string | undefined;
  skuFilter: string;
  setSkuFilter: (sku: string) => void;
  fetch: () => Promise<void>;
  nextPage: () => void;
  prevPage: () => void;
  goToFirstPage: () => void;
}

/**
 * Hook para buscar pedidos do ML com paginação por cursor
 *
 * NÃO faz fetch automático - chame fetch() manualmente
 *
 * @example
 * ```tsx
 * const { orders, loading, fetch, setSkuFilter, skuFilter } = useMLOrders({ limit: 50 });
 *
 * // Buscar pedidos
 * fetch();
 *
 * // Filtrar por SKU
 * setSkuFilter('3D-VASO');
 * fetch();
 * ```
 */
export function useMLOrders({
  limit = 50,
}: UseMLOrdersParams = {}): UseMLOrdersReturn {
  const [orders, setOrders] = useState<MLOrderFull[]>([]);
  const [paging, setPaging] = useState<Paging | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [cacheWarning, setCacheWarning] = useState<string | undefined>(undefined);
  const [skuFilter, setSkuFilter] = useState<string>('');

  // Cursor state for navigation
  const [currentCursor, setCurrentCursor] = useState<string | null>(null);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');

  // History stack for going back
  const cursorHistoryRef = useRef<string[]>([]);

  // Store current sku filter in ref to use in pagination
  const skuFilterRef = useRef<string>('');
  skuFilterRef.current = skuFilter;

  const fetchOrders = useCallback(async (cursor: string | null = null, dir: 'next' | 'prev' = 'next', sku?: string) => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        limit: limit.toString(),
        direction: dir,
      });

      if (cursor) {
        params.append('cursor', cursor);
      }

      const skuToUse = sku !== undefined ? sku : skuFilterRef.current;
      if (skuToUse) {
        params.append('sku', skuToUse);
      }

      const response = await fetch(`/api/ml-orders?${params.toString()}`);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Error:', errorText);
        throw new Error(`Erro ao buscar pedidos: ${response.status}`);
      }

      const data: MLOrdersResponse = await response.json();

      setOrders(data.orders);
      setPaging(data.paging);
      setCacheWarning(data.cache_warning);
    } catch (err: any) {
      console.error('Erro ao buscar pedidos:', err);
      setError(err.message || 'Erro desconhecido');
      setOrders([]);
      setPaging(null);
    } finally {
      setLoading(false);
    }
  }, [limit]);

  const fetchWithCurrentFilters = useCallback(async () => {
    cursorHistoryRef.current = [];
    setCurrentCursor(null);
    setDirection('next');
    await fetchOrders(null, 'next');
  }, [fetchOrders]);

  const nextPage = useCallback(() => {
    if (paging?.has_next && paging.next_cursor) {
      if (paging.current_cursor) {
        cursorHistoryRef.current.push(paging.current_cursor);
      }
      setCurrentCursor(paging.next_cursor);
      setDirection('next');
      fetchOrders(paging.next_cursor, 'next');
    }
  }, [paging, fetchOrders]);

  const prevPage = useCallback(() => {
    if (paging?.has_prev) {
      const historyLength = cursorHistoryRef.current.length;
      if (historyLength > 0) {
        const prevCursor = cursorHistoryRef.current.pop();
        setCurrentCursor(prevCursor || null);
        setDirection('next');
        fetchOrders(prevCursor || null, 'next');
      } else if (paging.prev_cursor) {
        setCurrentCursor(paging.prev_cursor);
        setDirection('prev');
        fetchOrders(paging.prev_cursor, 'prev');
      }
    }
  }, [paging, fetchOrders]);

  const goToFirstPage = useCallback(() => {
    cursorHistoryRef.current = [];
    setCurrentCursor(null);
    setDirection('next');
    fetchOrders(null, 'next');
  }, [fetchOrders]);

  return {
    orders,
    paging,
    loading,
    error,
    cacheWarning,
    skuFilter,
    setSkuFilter,
    fetch: fetchWithCurrentFilters,
    nextPage,
    prevPage,
    goToFirstPage,
  };
}
