export type Version = { n: number; at: string; prompt: string; summary: string }
export type Stage = 'queued' | 'writing' | 'checking' | 'fixing'
export type Palette = { accent?: string; bg?: string; ink?: string }
export type Settings = {
  style?: string; mode?: string; font?: string; radius?: string; density?: string; hero?: string; motion?: string; tone?: string
  language?: string; notes?: string; palette?: Palette; sections?: string[]
  contacts?: { phone?: string; telegram?: string; email?: string; address?: string; hours?: string }
}
export type Submission = { at: string; form: string; fields: Record<string, string> }
export type Asset = { name: string; kind: 'photo' | 'reference'; caption: string }
export type AppState = {
  id: string; title: string; status: 'draft' | 'working' | 'ready' | 'failed'; error: string | null; current: number; versions: Version[]
  stage: Stage | null; startedAt: string | null; queuePosition: number; settings: Settings; assets: Asset[]
}

export async function api(path: string, init?: RequestInit) {
  const response = await fetch(path, { cache: 'no-store', credentials: 'same-origin', ...init, headers: { 'Content-Type': 'application/json', ...init?.headers } })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw Object.assign(new Error(typeof body.error === 'string' ? body.error : 'Что-то пошло не так.'), { status: response.status, code: body.code })
  return body
}

/** Shrinks a photo or screenshot in the browser so uploads stay small on a phone connection. */
export async function shrinkImage(file: File, maxSide = 1600): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const longest = Math.max(bitmap.width, bitmap.height)
  if (longest <= maxSide && file.size <= 1_500_000 && /^image\/(jpeg|png|webp)$/.test(file.type)) { bitmap.close(); return file }
  const scale = Math.min(1, maxSide / longest)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const toBlob = (type: string) => new Promise<Blob | null>(resolve => canvas.toBlob(resolve, type, 0.86))
  const webp = await toBlob('image/webp')
  if (webp && webp.type === 'image/webp') return webp
  const jpeg = await toBlob('image/jpeg')
  if (!jpeg) throw new Error('Не удалось подготовить изображение.')
  return jpeg
}
