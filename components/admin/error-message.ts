const CONNECTION_ERROR = "No se pudo conectar. Revisá tu conexión e intentá de nuevo."

/**
 * What to show when a save fails. The API hooks throw errors already worded
 * for the user; a request that never reached the server throws a TypeError
 * with the browser's own (English) text, which is replaced here.
 */
export function errorMessage(err: unknown): string {
  if (err instanceof Error && !(err instanceof TypeError) && err.message) {
    return err.message
  }
  return CONNECTION_ERROR
}
