# Despliegue de StyleSkill en Vercel + PostgreSQL

Esta guía explica cómo publicar **StyleSkill** en producción en Vercel con base de datos PostgreSQL gratuita (Neon o Supabase), dejando el salón de tu madre **gratis de por vida**, activando pruebas de **14 días** para nuevos salones y cobrando mensualidades desde tu panel `/superadmin`.

---

## 1. Crear la base de datos PostgreSQL gratuita

Puedes usar cualquiera de estas dos opciones gratuitas:
- **Neon** (https://neon.tech): crea un proyecto y copia el *Connection String* (`postgresql://...`).
- **Supabase** (https://supabase.com): crea un proyecto y copia la URI de conexión (*Transaction / Session pooler* o directa `postgresql://...`).

---

## 2. Subir el código a GitHub e importar en Vercel

1. Sube la carpeta del proyecto a un repositorio privado o público en **GitHub**.
2. Entra a **Vercel** -> **Add New Project** -> importa tu repositorio.
3. `vercel.json` ya configura automáticamente el comando `npm run vercel-build`, que genera el cliente Prisma para PostgreSQL, sincroniza las tablas (`prisma db push --schema=prisma/schema.postgres.prisma`) y compila Next.js.

---

## 3. Configurar Variables de Entorno en Vercel

Antes de dar clic en **Deploy** (o desde *Settings → Environment Variables*), agrega:

| Variable | Descripción | Ejemplo |
|---|---|---|
| `DATABASE_URL` | URI de PostgreSQL de Neon o Supabase | `postgresql://...?sslmode=require` |
| `AUTH_SECRET` | Clave secreta larga (32+ caracteres) para cookies | `styleskill_prod_9283kjsdf8923...` |
| `NEXT_PUBLIC_APP_URL` | Tu URL final en Vercel o dominio propio | `https://styleskill.vercel.app` |
| `SUPERADMIN_EMAIL` | Tu correo exclusivo para entrar a `/superadmin` | `tucorreo@dominio.com` |
| `SUPERADMIN_PASSWORD` | Tu contraseña fuerte de Super-Admin | `ClaveMuySegura2026!` |

### Variables opcionales de cobro automático en línea
Si activas pasarela automática (si no las pones, funciona el cobro por transferencia Nequi/Daviplata/Banco con aprobación en 1 clic):

- **Wompi (Colombia: Nequi, PSE, Tarjetas):**
  - `WOMPI_PUBLIC_KEY`
  - `WOMPI_INTEGRITY_SECRET`
  - `WOMPI_EVENTS_SECRET`
  - `WOMPI_ENV` (`sandbox` o `production`)
  - URL de eventos Webhook en Wompi: `https://tu-dominio/api/webhooks/wompi`

- **Stripe (Internacional):**
  - `STRIPE_SECRET_KEY`
  - `STRIPE_WEBHOOK_SECRET`
  - URL de Webhook en Stripe: `https://tu-dominio/api/webhooks/stripe`

---

## 4. Cargar los datos iniciales en PostgreSQL (solo la primera vez)

Desde tu computador, apuntando temporalmente `DATABASE_URL` al PostgreSQL de producción, ejecuta:

```powershell
npx prisma db push --schema=prisma/schema.postgres.prisma
npm run db:seed
```

Con esto quedará creado:
- **Salón Aura** (`/b/salon-aura`) con licencia **Gratis de por vida** (`isLifetimeFree = true`, `$0/mes`, sin vencimiento).
- **Barbería Norte** (`/b/barberia-norte`) en prueba de **14 días**.
- La configuración global de cobros lista para editar desde `/superadmin`.

---

## 5. Flujo comercial diario

1. **Clientes interesados** entran a `/crear-negocio` (*Solicitar mi salón*) y dejan sus datos.
2. Tú recibes la solicitud en **`/superadmin`** (y opcionalmente por WhatsApp), revisas o cobras el setup si aplica, y creas/configuras su salón con **14 días de prueba gratis** (o activo 30 días, o gratis de por vida si lo decides).
3. Cada salón es independiente y puede personalizar desde su panel (`/admin/configuracion`) su nombre, enlace público `/b/...`, logotipo, palabra monumental del hero, colores, tema oscuro/claro, servicios y QR imprimible.
4. Al vencer los 14 días, el salón ve su pantalla de renovación en `/admin/suscripcion` (excepto el salón de tu madre, que nunca expira).
