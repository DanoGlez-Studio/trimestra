/** Digits of the codes sent by email (Better Auth's default). */
export const LOGIN_CODE_LENGTH = 6;

/** Keeps only the digits, so a code pasted as "123 456" works. */
export function cleanLoginCode(value: string): string {
  return value.replace(/\D/g, "").slice(0, LOGIN_CODE_LENGTH);
}

/** Explains why a code was not sent or not accepted, and what to do next. */
export function loginCodeError(error: { status?: number; code?: string }): string {
  switch (error.code) {
    case "INVALID_CODE":
      return "El código no es correcto. Revísalo e inténtalo de nuevo.";
    case "OTP_HAS_EXPIRED":
      return "El código ha caducado. Pide otro.";
    case "TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE":
      return "Demasiados intentos con este código. Pide otro.";
    case "INVALID_TWO_FACTOR_COOKIE":
      return "Ha pasado demasiado tiempo. Vuelve a escribir tu contraseña.";
    case "ACCOUNT_TEMPORARILY_LOCKED":
      return "Demasiados intentos fallidos. Espera 15 minutos antes de volver a probar.";
  }
  if (error.status === 429) return "Demasiados intentos seguidos. Espera unos segundos y vuelve a probar.";
  return "No hemos podido completar la verificación. Inténtalo de nuevo.";
}
