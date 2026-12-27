// Общие параметры Web Crypto для Vite и браузера. Сам пароль в сборку не попадает.
export function passwordKey(password: string) {
  return crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey'])
}

export function galleryKey(key: CryptoKey, salt: Uint8Array<ArrayBuffer>) {
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 600000, hash: 'SHA-256' },
    key, { name:'AES-GCM', length:256 }, false, ['encrypt', 'decrypt'],
  )
}

export async function unlock(key: CryptoKey, envelope: string) {
  const bytes = Uint8Array.from(atob(envelope), ch => ch.charCodeAt(0))
  const aes = await galleryKey(key, bytes.slice(0,16))
  try {
    const content = await crypto.subtle.decrypt(
      {name:'AES-GCM', iv:bytes.slice(16,28)}, aes, bytes.slice(28),
    )
    return new TextDecoder().decode(content)
  } catch {
    throw new Error('Неверный пароль. Попробуйте ещё раз.')
  }
}

// Браузер сохраняет неизвлекаемый ключ только с согласия мастера.
export function savedKey(action: 'read' | 'save' | 'forget', key?: CryptoKey) {
  return new Promise<CryptoKey | undefined>((resolve, reject) => {
    const request = indexedDB.open('shey-master', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('keys')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const tx = db.transaction('keys', action === 'read' ? 'readonly' : 'readwrite')
      const store = tx.objectStore('keys')
      const id = location.pathname
      const read = action === 'read' ? store.get(id) : undefined
      if (action === 'forget') store.delete(id)
      if (action === 'save' && key) store.put(key, id)
      tx.oncomplete = () => { db.close(); resolve(read?.result) }
      tx.onabort = () => { db.close(); reject(tx.error) }
    }
  })
}
