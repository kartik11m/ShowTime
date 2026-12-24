export function artwork(path, size = 'original') {
  if (!path) return '/backgroundImage.png'
  const base = import.meta.env.VITE_TMDB_IMAGE_BASE_URL
  const url = path.startsWith('https://') ? path : base + path
  return url.replace('/t/p/original/', '/t/p/' + size + '/')
}

export function fallbackImage(event) {
  const image = event.currentTarget
  if (!image.src.endsWith('/backgroundImage.png')) image.src = '/backgroundImage.png'
}
