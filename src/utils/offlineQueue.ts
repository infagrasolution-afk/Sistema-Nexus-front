/**
 * Motor Universal de Contingencia Offline / Online (APEX ERP Venezuela)
 * - Guarda ventas del POS y cualquier operación de escritura (POST, PUT, PATCH, DELETE)
 *   cuando falla el internet o la electricidad.
 * - Almacena caché local de lecturas (GET) para que todas las pantallas funcionen sin conexión.
 * - Cuando regresa el internet, sincroniza automáticamente toda la cola con la Base de Datos.
 */

export interface OfflineSale {
  local_id: string;
  created_at: string;
  sale_data: any;
  totals: {
    subtotal: number;
    tax: number;
    igtf: number;
    total: number;
    currency: string;
  };
}

export interface OfflineMutationItem {
  id: string;
  created_at: string;
  method: 'post' | 'put' | 'patch' | 'delete';
  url: string;
  data: any;
  headers?: Record<string, string>;
  description?: string;
}

const OFFLINE_QUEUE_KEY = 'apex_pos_offline_sales_queue';
const UNIVERSAL_MUTATION_QUEUE_KEY = 'apex_universal_offline_mutations_v1';
const OFFLINE_GET_CACHE_PREFIX = 'apex_offline_cache_v1:';

function notifyQueueChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('apex-offline-queue-updated'));
  }
}

// ── 1. Cola de Ventas POS ─────────────────────────────────────────────────────

export const getOfflineSales = (): OfflineSale[] => {
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error('Error leyendo cola offline POS:', e);
    return [];
  }
};

export const saveOfflineSale = (saleData: any, totals: any): OfflineSale => {
  const queue = getOfflineSales();
  const localId = `OFFLINE-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const item: OfflineSale = {
    local_id: localId,
    created_at: new Date().toISOString(),
    sale_data: saleData,
    totals: totals,
  };
  queue.push(item);
  localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
  notifyQueueChanged();
  return item;
};

export const removeOfflineSale = (localId: string): void => {
  const queue = getOfflineSales();
  const filtered = queue.filter((item) => item.local_id !== localId);
  localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(filtered));
  notifyQueueChanged();
};

export const clearOfflineSales = (): void => {
  localStorage.removeItem(OFFLINE_QUEUE_KEY);
  notifyQueueChanged();
};

// ── 2. Cola Universal de Escrituras Offline (Todos los Módulos del ERP) ───────

export const getOfflineMutations = (): OfflineMutationItem[] => {
  try {
    const raw = localStorage.getItem(UNIVERSAL_MUTATION_QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export const enqueueOfflineMutation = (
  method: string,
  url: string,
  data: any,
  headers?: Record<string, string>
): OfflineMutationItem => {
  const queue = getOfflineMutations();
  const item: OfflineMutationItem = {
    id: `MUT-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    created_at: new Date().toISOString(),
    method: method.toLowerCase() as OfflineMutationItem['method'],
    url,
    data: typeof data === 'string' ? (() => { try { return JSON.parse(data); } catch { return data; } })() : data,
    headers,
    description: `${method.toUpperCase()} ${url}`,
  };
  queue.push(item);
  localStorage.setItem(UNIVERSAL_MUTATION_QUEUE_KEY, JSON.stringify(queue));
  notifyQueueChanged();
  return item;
};

export const removeOfflineMutation = (id: string): void => {
  const queue = getOfflineMutations().filter((item) => item.id !== id);
  localStorage.setItem(UNIVERSAL_MUTATION_QUEUE_KEY, JSON.stringify(queue));
  notifyQueueChanged();
};

export const getTotalPendingOfflineCount = (): number => {
  return getOfflineSales().length + getOfflineMutations().length;
};

// ── 3. Sincronización Automática con la Base de Datos al Volver Internet ─────

let isCurrentlySyncing = false;

export const syncOfflineSales = async (
  apiClient: any
): Promise<{ synced: number; failed: number }> => {
  if (isCurrentlySyncing) return { synced: 0, failed: 0 };
  isCurrentlySyncing = true;

  let synced = 0;
  let failed = 0;

  try {
    // A) Sincronizar cola de ventas POS
    const posQueue = getOfflineSales();
    for (const item of posQueue) {
      try {
        await apiClient.post('/sales/', item.sale_data, { headers: { 'X-Bypass-Offline-Queue': '1' } });
        removeOfflineSale(item.local_id);
        synced++;
      } catch (e) {
        console.error(`Error sincronizando venta offline ${item.local_id}:`, e);
        failed++;
      }
    }

    // B) Sincronizar cola universal de mutaciones (Productos, Clientes, Compras, Inventario, Pagos, etc.)
    const mutQueue = getOfflineMutations();
    for (const mut of mutQueue) {
      try {
        await apiClient.request({
          method: mut.method,
          url: mut.url,
          data: mut.data,
          headers: { ...(mut.headers || {}), 'X-Bypass-Offline-Queue': '1' },
        });
        removeOfflineMutation(mut.id);
        synced++;
      } catch (e) {
        console.error(`Error sincronizando operación offline ${mut.id} (${mut.url}):`, e);
        failed++;
      }
    }
  } finally {
    isCurrentlySyncing = false;
    notifyQueueChanged();
  }

  return { synced, failed };
};

// ── 4. Caché Local para Consultas GET en Modo Offline ─────────────────────────

export const saveOfflineGetCache = (key: string, data: any): void => {
  try {
    localStorage.setItem(
      `${OFFLINE_GET_CACHE_PREFIX}${key}`,
      JSON.stringify({ updated_at: Date.now(), data })
    );
  } catch {
    // Si localStorage se llena, ignorar silenciosamente
  }
};

export const loadOfflineGetCache = (key: string): any | null => {
  try {
    const raw = localStorage.getItem(`${OFFLINE_GET_CACHE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.data ?? null;
  } catch {
    return null;
  }
};

// ── 5. Credenciales Cacheadas para Login Offline Seguro (Hash SHA-256) ────────

const OFFLINE_AUTH_KEY = 'apex_offline_auth_v1';

async function hashCredential(username: string, password: string): Promise<string> {
  const normalized = `${username.trim().toLowerCase()}::${password}`;
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const data = new TextEncoder().encode(normalized);
    const digest = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let h = 2166136261;
  for (let i = 0; i < normalized.length; i++) {
    h ^= normalized.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

export async function saveOfflineCredential(
  username: string,
  password: string,
  token: string,
  refreshToken: string,
  tenantId: any,
  user: any
): Promise<void> {
  try {
    const key = username.trim().toLowerCase();
    const hash = await hashCredential(username, password);
    const raw = localStorage.getItem(OFFLINE_AUTH_KEY);
    const map = raw ? JSON.parse(raw) : {};
    map[key] = {
      hash,
      token,
      refresh_token: refreshToken,
      tenant_id: tenantId,
      user,
      saved_at: new Date().toISOString(),
    };
    localStorage.setItem(OFFLINE_AUTH_KEY, JSON.stringify(map));
  } catch (e) {
    console.warn('No se pudo guardar credencial offline:', e);
  }
}

export async function verifyOfflineCredential(
  username: string,
  password: string
): Promise<{ token: string; refresh_token: string; tenant_id: any; user: any } | null> {
  try {
    const key = username.trim().toLowerCase();
    const raw = localStorage.getItem(OFFLINE_AUTH_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw);
    const entry = map[key];
    if (!entry) return null;
    const hash = await hashCredential(username, password);
    if (hash !== entry.hash) return null;
    return {
      token: entry.token,
      refresh_token: entry.refresh_token,
      tenant_id: entry.tenant_id,
      user: entry.user,
    };
  } catch {
    return null;
  }
}
