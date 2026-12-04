# Motos y Motos — publicación gratuita (Netlify + Render)

## Qué se conserva
- La interfaz HTML/CSS/JavaScript y las imágenes.
- Node.js sin dependencias externas.
- API REST GET, POST, PUT y DELETE.
- `data/productos.json` como almacenamiento del CRUD.
- La dirección actual de Netlify: `https://motos-y-motos.netlify.app/`.

## Limitación crítica del plan gratuito
Render Free duerme el servicio tras 15 minutos sin tráfico y tarda alrededor de un minuto en despertar. Su sistema de archivos es efímero: los cambios del JSON (incluidas fotos subidas) se pierden cuando el servicio se reinicia, duerme o se vuelve a desplegar. No uses esta modalidad para información real ni como catálogo comercial con datos que deban conservarse. Haz una copia de `data/productos.json` antes y después de las demostraciones. Render Free no permite discos persistentes.

## Paso 1 — Subir el backend a GitHub
1. Crea un repositorio nuevo en GitHub, por ejemplo `motos-y-motos-crud`.
2. Sube el contenido de esta carpeta (`MotosYMotos_Avance3`) a la raíz del repositorio. No subas contraseñas reales ni archivos `.env`.
3. Confirma que `server.js`, `package.json`, `render.yaml` y `data/productos.json` estén en la raíz. La carpeta `netlify-public/` contiene una copia solo de los archivos del sitio estático para Netlify.

## Paso 2 — Crear el servicio Node.js en Render
1. Entra a https://render.com/ e inicia sesión.
2. Selecciona **New + → Web Service** y conecta el repositorio de GitHub.
3. Configura: Runtime **Node**, Build Command `npm install`, Start Command `npm start`, Instance Type **Free**.
4. En **Environment**, crea `NODE_ENV` = `production` y `ADMIN_PASSWORD` = una contraseña nueva, larga y exclusiva para esta demostración. No uses `admin123`.
5. Crea el servicio y espera a que el despliegue termine.
6. Abre `https://TU-SERVICIO.onrender.com/api/health`. Debe responder JSON con `ok: true`.
7. Copia el dominio exacto asignado por Render.

## Paso 3 — Conectar Netlify con Render
1. En esta carpeta, abre `netlify-public/_redirects`.
2. Reemplaza `NOMBRE-DEL-SERVICIO` por el nombre exacto de tu servicio Render. Ejemplo: si el backend es `motos-y-motos-api.onrender.com`, la regla queda:
   `/api/*  https://motos-y-motos-api.onrender.com/api/:splat  200`
3. En la configuración de construcción de Netlify, establece **Publish directory** como `netlify-public` y deja vacío el Build command. Mantén el mismo sitio existente. Si tu sitio ya está conectado a GitHub, guarda la configuración y vuelve a desplegar. Si haces deploy manual, arrastra únicamente el contenido de `netlify-public/` a Netlify.
4. No cambies el nombre del sitio Netlify ni elimines su dominio `motos-y-motos.netlify.app`.

## Paso 4 — Probar
1. Abre `https://motos-y-motos.netlify.app/api/health`. Debe responder `ok: true` (la primera petición puede tardar por el arranque en frío).
2. Abre la web y el catálogo: los registros iniciales deben aparecer.
3. Inicia sesión en **Mi cuenta** con usuario `admin` y la contraseña que configuraste en Render.
4. En Administración prueba crear, editar y eliminar un registro.
5. Abre el catálogo desde otro dispositivo. Los cambios se verán mientras el servicio conserve su estado actual.
6. Para comprobar que la protección funciona, cierra sesión e intenta enviar una modificación: la API debe responder 401.

## Seguridad y alcance
- Las escrituras del CRUD están protegidas por una sesión HttpOnly emitida por Node.js. El usuario y contraseña del administrador se configuran como variable privada `ADMIN_PASSWORD` en Render.
- El registro/inicio de sesión de clientes continúa siendo una demostración local del navegador (`localStorage`); no es autenticación real entre dispositivos.
- El endpoint GET del catálogo es público. POST, PUT y DELETE requieren sesión de administrador.
- La sesión de administrador vive en memoria y se invalida si Render reinicia el proceso; vuelve a iniciar sesión cuando ocurra.
- No guardes datos personales, pedidos reales ni información sensible. El archivo JSON no es una base de datos transaccional y puede sufrir conflictos si varias personas escriben a la vez.

## Para ejecutar localmente
`npm start` y abrir `http://localhost:3000`. En local, si no defines `NODE_ENV=production` ni `ADMIN_PASSWORD`, la contraseña de demostración es `admin123`. Cámbiala antes de cualquier publicación.
