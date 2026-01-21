import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/firebase-admin';
import {
  isCacheValid,
  getCacheAgeMinutes,
} from '@/lib/ml-cache';
import type { FirebaseOrder, MLOrderFull, MLOrdersResponse } from '@/types';

/**
 * API para buscar pedidos paginados com cache inteligente
 *
 * Query params:
 * - cursor: cursor para paginação (timestamp do último documento) - RECOMENDADO
 * - direction: 'next' ou 'prev' para navegação (default: 'next')
 * - limit: quantidade de resultados (default: 50)
 * - sku: filtrar por SKU
 *
 * Estratégia de paginação:
 * - Cursor-based: usa startAfter para eficiência O(1)
 * - Evita offset que é O(n) para grandes conjuntos
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const cursor = searchParams.get('cursor');
    const direction = searchParams.get('direction') || 'next';
    const limit = parseInt(searchParams.get('limit') || '50');
    const skuFilter = searchParams.get('sku');

    console.log('📋 Buscando pedidos:', { cursor, direction, limit, skuFilter });

    // Build collection reference
    const ordersCollection = db.collection('orders');

    // 1. Build query based on direction
    let query;

    if (cursor) {
      const cursorTimestamp = parseInt(cursor);
      if (!isNaN(cursorTimestamp)) {
        if (direction === 'prev') {
          // Going backwards: get newer items (ascending order, then reverse)
          query = ordersCollection.orderBy('syncedAt', 'asc');
          if (skuFilter) {
            query = query.where('sku', '==', skuFilter);
          }
          query = query.startAfter(cursorTimestamp).limit(limit);
        } else {
          // Going forwards: get older items (descending order)
          query = ordersCollection.orderBy('syncedAt', 'desc');
          if (skuFilter) {
            query = query.where('sku', '==', skuFilter);
          }
          query = query.startAfter(cursorTimestamp).limit(limit);
        }
      } else {
        // Invalid cursor, get first page
        query = ordersCollection.orderBy('syncedAt', 'desc');
        if (skuFilter) {
          query = query.where('sku', '==', skuFilter);
        }
        query = query.limit(limit);
      }
    } else {
      // No cursor: get first page
      query = ordersCollection.orderBy('syncedAt', 'desc');
      if (skuFilter) {
        query = query.where('sku', '==', skuFilter);
      }
      query = query.limit(limit);
    }

    const snapshot = await query.get();

    if (snapshot.empty && !cursor) {
      return NextResponse.json({
        orders: [],
        paging: {
          total: 0,
          limit,
          offset: 0,
          has_next: false,
          has_prev: false,
        },
      });
    }

    // 2. Get total count for display purposes
    let countQuery = ordersCollection.orderBy('syncedAt', 'desc');
    if (skuFilter) {
      countQuery = countQuery.where('sku', '==', skuFilter);
    }
    const countSnapshot = await countQuery.count().get();
    const total = countSnapshot.data().count;

    // 3. Process orders - reverse if we went backwards
    let docs = snapshot.docs;
    if (direction === 'prev' && cursor) {
      docs = docs.reverse();
    }

    const orders: MLOrderFull[] = [];
    const staleOrderIds: string[] = [];

    for (const doc of docs) {
      const firebaseOrder = { id: doc.id, ...doc.data() } as FirebaseOrder;

      // Check cache validity
      const cacheIsValid = isCacheValid(firebaseOrder.ml_cached_at);

      // ALWAYS use cached data (even if stale)
      if (firebaseOrder.ml_cached_data) {
        const mlData = firebaseOrder.ml_cached_data;

        // Track stale orders for background refresh
        if (!cacheIsValid) {
          staleOrderIds.push(doc.id);
        }

        // Merge Firebase + ML data
        const fullOrder: MLOrderFull = {
          ...firebaseOrder,
          ml_data: mlData,
          is_using_cache: !cacheIsValid,
          cache_age_minutes: getCacheAgeMinutes(firebaseOrder.ml_cached_at),
        };

        orders.push(fullOrder);
      } else {
        console.error(`❌ Pedido ${doc.id} sem cache, pulando`);
        continue;
      }
    }

    // 4. Queue stale orders for background refresh
    if (staleOrderIds.length > 0) {
      console.log(`🔄 Queueing ${staleOrderIds.length} orders for background refresh`);
      queueOrdersForRefresh(staleOrderIds).catch((err) =>
        console.error('Erro ao adicionar pedidos na fila:', err)
      );
    }

    // 5. Calculate cursors for navigation
    const firstOrder = orders[0];
    const lastOrder = orders[orders.length - 1];

    // Determine if there are more pages
    let hasNext = false;
    let hasPrev = false;

    if (orders.length > 0) {
      // Check if there are more items after the last one (older items)
      let nextCheckQuery = ordersCollection.orderBy('syncedAt', 'desc');
      if (skuFilter) {
        nextCheckQuery = nextCheckQuery.where('sku', '==', skuFilter);
      }
      const nextCheck = await nextCheckQuery
        .startAfter(lastOrder.syncedAt)
        .limit(1)
        .get();
      hasNext = !nextCheck.empty;

      // Check if there are more items before the first one (newer items)
      let prevCheckQuery = ordersCollection.orderBy('syncedAt', 'asc');
      if (skuFilter) {
        prevCheckQuery = prevCheckQuery.where('sku', '==', skuFilter);
      }
      const prevCheck = await prevCheckQuery
        .startAfter(firstOrder.syncedAt)
        .limit(1)
        .get();
      hasPrev = !prevCheck.empty;
    }

    // 6. Generate cache warning
    const cacheWarning =
      staleOrderIds.length > 0
        ? `${staleOrderIds.length} pedidos sendo atualizados em background...`
        : undefined;

    const response: MLOrdersResponse = {
      orders,
      paging: {
        total,
        limit,
        offset: 0, // Legacy - not used in cursor-based pagination
        has_next: hasNext,
        has_prev: hasPrev,
        // Cursor-based pagination
        next_cursor: hasNext && lastOrder ? lastOrder.syncedAt?.toString() : undefined,
        prev_cursor: hasPrev && firstOrder ? firstOrder.syncedAt?.toString() : undefined,
        current_cursor: firstOrder?.syncedAt?.toString(),
      },
      cache_warning: cacheWarning,
      synced_at: orders[0]?.syncedAt,
      refreshing_count: staleOrderIds.length,
      last_updated: Date.now(),
    };

    return NextResponse.json(response);
  } catch (error: any) {
    console.error('❌ Erro ao buscar pedidos:', error);

    return NextResponse.json(
      {
        error: error.message,
        hint: 'Erro ao buscar pedidos. Verifique logs do servidor.',
      },
      { status: 500 }
    );
  }
}

/**
 * Adiciona pedidos na fila para refresh em background
 * Não aguarda a conclusão - dispara e esquece
 */
async function queueOrdersForRefresh(orderIds: string[]): Promise<void> {
  const batch = db.batch();

  // Limitar a 10 pedidos por vez para não sobrecarregar a fila
  const limitedOrderIds = orderIds.slice(0, 10);

  for (const orderId of limitedOrderIds) {
    const queueRef = db.collection('refresh_queue').doc();
    batch.set(queueRef, {
      orderId,
      status: 'pending',
      priority: 1,
      createdAt: Date.now(),
      retryCount: 0,
    });
  }

  await batch.commit();

  // Disparar worker para processar fila (fire and forget)
  const baseUrl = process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : 'http://localhost:3000';

  fetch(`${baseUrl}/api/ml-orders/process-queue`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  }).catch(() => {
    // Ignora erro - o cron irá processar a fila eventualmente
  });
}
