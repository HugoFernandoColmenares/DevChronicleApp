const AUTH_HOST = process.env.DEVCHRONICLE_AUTH_EMULATOR
  ? `http://${process.env.DEVCHRONICLE_AUTH_EMULATOR}/identitytoolkit.googleapis.com`
  : 'https://identitytoolkit.googleapis.com';
const TOKEN_HOST = process.env.DEVCHRONICLE_AUTH_EMULATOR
  ? `http://${process.env.DEVCHRONICLE_AUTH_EMULATOR}/securetoken.googleapis.com`
  : 'https://securetoken.googleapis.com';

let session = null; // { idToken, refreshToken, expiresAt }

/**
 * The process must list its tools before any credential exists. Firestore calls
 * read the three variables here, and a missing one throws instead of exiting.
 */
function credentials() {
  const key = process.env.DEVCHRONICLE_WEB_API_KEY ?? '';
  const email = process.env.DEVCHRONICLE_EMAIL ?? '';
  const password = process.env.DEVCHRONICLE_PASSWORD ?? '';
  const missing = [];
  if (!key) missing.push('DEVCHRONICLE_WEB_API_KEY');
  if (!email) missing.push('DEVCHRONICLE_EMAIL');
  if (!password) missing.push('DEVCHRONICLE_PASSWORD');
  if (missing.length > 0) {
    throw new Error(
      `Faltan ${missing.join(', ')}. Hacen falta para hablar con Firestore; el servidor lista las herramientas sin ellas.`,
    );
  }
  return { key, email, password };
}

export async function idToken() {
  if (session && Date.now() < session.expiresAt - 60_000) {
    return session.idToken;
  }

  const { key, email, password } = credentials();

  if (session?.refreshToken) {
    const response = await fetch(`${TOKEN_HOST}/v1/token?key=${key}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: session.refreshToken,
      }),
    });
    if (response.ok) {
      const payload = await response.json();
      session = {
        idToken: payload.id_token,
        refreshToken: payload.refresh_token,
        expiresAt: Date.now() + Number(payload.expires_in) * 1000,
      };
      return session.idToken;
    }
  }

  const response = await fetch(`${AUTH_HOST}/v1/accounts:signInWithPassword?key=${key}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  if (!response.ok) {
    throw new Error('No se pudo iniciar sesión como publicador (revisa las variables de entorno).');
  }
  const payload = await response.json();
  session = {
    idToken: payload.idToken,
    refreshToken: payload.refreshToken,
    expiresAt: Date.now() + Number(payload.expiresIn) * 1000,
  };
  return session.idToken;
}
