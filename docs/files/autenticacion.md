# Autenticación

El Estudio usa Firebase Authentication con el proveedor de Google. No hay correo y contraseña, ni proveedores anónimos, ni registro abierto.

El flujo:

1. La persona abre `/admin` y, si no hay sesión, llega a `/admin/login`.
2. «Continuar con Google» abre `signInWithPopup`. En el emulador, esa ventana es el selector de cuentas falsas del emulador de Auth. Para automatizar en local también aparece «Autor del emulador» (`signInEmulatorAdmin`), que solo existe con emuladores.
3. La app lee `admins/{uid}`. Si el documento existe, entra al listado. Si no existe, muestra `/admin/denied` y no ofrece un botón para autoinvitarse.
4. Cerrar sesión vuelve al diario.

Los documentos `admins/{uid}` se crean en la consola de Firebase (Firestore → iniciar colección `admins`, id = uid de Authentication). En local, `npm run seed:admin` escribe uno solo en el emulador, con uid `local-admin` y correo `admin@devchronicle.test`. Ese script no corre contra un proyecto en la nube.

En producción hay que activar el proveedor Google y agregar a los dominios autorizados `localhost` (si se prueba el build contra el proyecto real), `devchronicle-hugo.web.app` y `devchronicle-hugo.firebaseapp.com`.

La pestaña «Estudio» de la navegación solo se muestra a cuentas autoras. El resto de visitantes llega al Estudio desde «Acceso del autor», en el pie.

## Cuenta editora del MCP

El servidor local `tools/devchronicle-mcp` no usa Google. Inicia sesión con correo y contraseña y escribe en Firestore como `editors/{uid}`.

- En el emulador, `npm run seed:admin` crea `publicador@devchronicle.test` con la contraseña `devchronicle-publicador` y el documento `editors/local-publisher`.
- En producción la cuenta prevista es `publicador@devchronicle.local`. Hay que crearla en Authentication (correo/contraseña) y, con su uid, el documento `editors/{uid}`. Ningún cliente puede crear ese documento: se hace en la consola.
- Esa cuenta puede crear, editar, publicar y despublicar artículos y desafíos. No puede borrarlos. Borrar sigue siendo del Estudio, con una cuenta `admins/{uid}`.
- Las variables `DEVCHRONICLE_WEB_API_KEY`, `DEVCHRONICLE_EMAIL` y `DEVCHRONICLE_PASSWORD` no van al repositorio. El detalle está en `tools/devchronicle-mcp/README.md` y en [`security-rules.md`](./security-rules.md).
