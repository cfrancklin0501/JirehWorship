# Jireh Worship

App web para el equipo de alabanza: canciones con acordes sobre la letra, cambio de tono,
diagramas para piano, guitarra acústica, guitarra eléctrica y bajo, planeación de servicios
y modo en vivo (el líder cambia de canción o desplaza la letra y todos los dispositivos lo siguen).

- Funciona en cualquier navegador (Chrome, Safari, Edge, Firefox), en celular, tableta o computadora.
- Se puede instalar como app: en Android, menú ⋮ > «Instalar app»; en iPad/iPhone, Compartir > «Agregar a inicio».
- Abre sin internet con lo último que se cargó.
- Para ver y seguir al líder no hace falta cuenta. Para editar o dirigir, hay que ser editor.

## Archivos
| Archivo | Para qué sirve |
|---|---|
| `index.html`, `app.js` | La app |
| `firebase-config.js` | La configuración de tu proyecto de Firebase |
| `firestore.rules` | Reglas de seguridad (aquí va el correo del administrador): todos leen, solo los editores escriben. No se publica en el sitio. |
| `seed.json` | Himnos de ejemplo (botón «Importar canciones de ejemplo» en la pestaña Equipo) |
| `sw.js`, `manifest.webmanifest`, íconos | Instalación como app y uso sin internet |

## Puesta en marcha (una sola vez)
1. **Firestore Database** > Crear base de datos > pestaña **Reglas**: pega `firestore.rules` y toca **Publicar**.
2. **Authentication** > Método de acceso: **Google** habilitado.
3. **Vercel**: Add New > Project > importa este repositorio. Sin comandos de build: es un sitio estático.
4. **Authentication** > Configuración > **Dominios autorizados**: agrega el dominio que te dio Vercel (por ejemplo `jireh-worship.vercel.app`).
5. Abre la app, toca **Entrar** con tu cuenta de Google. En **Equipo**: importa los ejemplos y agrega el correo de cada editor.
