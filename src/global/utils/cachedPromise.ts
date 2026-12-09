const promiseCache = new Map<string, Promise<unknown>>()

/**
 * Mantém a mesma Promise para uma mesma chave. Necessário para que o hook `use`
 * do React 19 não suspenda indefinidamente com uma nova Promise a cada render.
 */
export function cachedPromise<Value>(key: string, createPromise: () => Promise<Value>): Promise<Value> {
  const cachedValue = promiseCache.get(key)
  if (cachedValue) {
    return cachedValue as Promise<Value>
  }

  const promise = createPromise()
  promiseCache.set(key, promise)
  return promise
}

/** Invalida cache após mutações (CRUD). Sem prefixo, limpa tudo. */
export function invalidateCachedPromises(prefix?: string): void {
  if (!prefix) {
    promiseCache.clear()
    return
  }

  for (const key of promiseCache.keys()) {
    if (key === prefix || key.startsWith(prefix)) {
      promiseCache.delete(key)
    }
  }
}
