// Отдельный ключ публикации. Не даёт доступа к GitHub API.
export async function galleryAccess(key: CryptoKey) {
  const encoder = new TextEncoder()
  const salt = encoder.encode('sheydanosi.github.io/gallery/v1')
  const signing = await crypto.subtle.deriveKey(
    {name:'PBKDF2', salt, iterations:600000, hash:'SHA-256'}, key,
    {name:'HMAC', hash:'SHA-256', length:256}, false, ['sign'],
  )
  const proof = await crypto.subtle.sign('HMAC', signing, encoder.encode('publish'))
  return btoa(String.fromCharCode(...new Uint8Array(proof)))
}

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

// В localStorage записываем только зашифрованный токен этого устройства.
export async function sealToken(key: CryptoKey, token: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const aes = await galleryKey(key, salt)
  const bytes = await crypto.subtle.encrypt({name:'AES-GCM', iv}, aes, new TextEncoder().encode(token))
  return btoa(String.fromCharCode(...salt, ...iv, ...new Uint8Array(bytes)))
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
