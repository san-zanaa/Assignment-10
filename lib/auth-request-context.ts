import { AsyncLocalStorage } from "node:async_hooks"

export type AuthRequestLogContext = {
  requestId: string
  stage: string
  errorLogged: boolean
}

export const authRequestContext =
  new AsyncLocalStorage<AuthRequestLogContext>()
