// Единственная точка входа. Закрытый ключ остаётся в сервисе GALLERY.
export default {
  fetch(request, env) {
    return env.GALLERY.fetch(request)
  }
}
