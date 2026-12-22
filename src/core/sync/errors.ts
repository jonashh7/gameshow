/** Fejl fra databasen. `retry` = nettet eller serveren svigtede, så det kan lykkes senere. */
export class RemoteError extends Error {
  readonly retry: boolean
  constructor(message: string, retry: boolean) {
    super(message)
    this.retry = retry
  }
}

type Result<T> = { data: T; error: { message: string; code?: string } | null; status: number }

/** 0 = intet svar. 401 er et udløbet login, der fornyes, når nettet er tilbage. */
const canRetry = (status: number) => status === 0 || status === 401 || status === 402 || status === 408 || status === 429 || status >= 500

export function check<T>(res: Result<T>): T {
  if (res.error) throw new RemoteError(res.error.message, canRetry(res.status))
  return res.data
}

/** Som check, men rækken må gerne findes: så nåede den frem første gang, selvom svaret gik tabt. */
export function checkInsert(res: Result<unknown>) {
  if (res.error?.code === '23505' && res.error.message.includes('_pkey"')) return
  check(res)
}
