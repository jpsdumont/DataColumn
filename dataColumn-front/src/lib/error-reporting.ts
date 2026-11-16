// Registro de erros do front. Por enquanto envia ao console do navegador.
export function reportError(error: unknown, context: Record<string, unknown> = {}) {
  console.error("[DataColumn]", error, context);
}
