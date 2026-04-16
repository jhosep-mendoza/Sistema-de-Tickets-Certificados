## 📁 Estructura de archivos

```
src/modules/certificates/
├── certificates.routes.ts      ← Router Express con todos los endpoints
├── certificates.controller.ts  ← Handlers HTTP (req/res)
├── certificates.service.ts     ← Lógica de negocio y acceso a BD
├── certificates.pdf.ts         ← Generación PDF con Puppeteer
├── certificates.email.ts       ← Envío email via Brevo API
├── certificates.schema.ts      ← Validación Zod
└── certificates.types.ts       ← Tipos TypeScript
```

---

## 🗄️ Base de Datos — Instrucciones de Integración

### ⚠️ Antes de continuar — Backup obligatorio

Antes de sincronizar, realiza un backup de la base de datos de producción:

```bash
pg_dump -U tu_usuario -d tu_base_de_datos > backup_produccion.sql
```

---

### 📦 Pasos para integrar el módulo

**1. Clona el repositorio e instala dependencias**

```bash
git clone <url-del-repositorio>
cd certificates-backend
npm install
```

**2. Configura las variables de entorno**

```bash
cp .env.example .env
```

Edita el `.env` y coloca la URL de tu base de datos de producción:

```env
DATABASE_URL="postgresql://usuario:password@localhost:5432/tickets"
```

**3. Sincroniza el schema con la base de datos**

```bash
npx prisma db push
```

> ✅ Esto **no borra datos**. Solo agrega las tablas y columnas nuevas del módulo de certificados.

**4. Genera el cliente de Prisma**

```bash
npx prisma generate
```

**5. Inicia el servidor**

```bash
npm run dev
```

---

### 📋 Tablas nuevas que agrega este módulo

| Tabla                   | Descripción                            |
|-------------------------|----------------------------------------|
| `certificate_templates` | Plantillas visuales de certificados    |
| `certificate_sent_logs` | Historial de envíos de certificados    |
| `reembolsos`            | Gestión de reembolsos de compras       |

---

### 🔧 Cambios en tablas existentes

| Tabla                | Cambio                                                        |
|----------------------|---------------------------------------------------------------|
| `comprobantes_pago`  | Se agrega columna `montoAjustado`                             |
| `compras`            | Se eliminan restricciones `@unique` en `qrPagoId` y `qrPagoAlias` |
| `qr_pagos`           | Relación cambiada de 1:1 a 1:N con `compras`                 |

---

### ❓ Por qué `db push` y no `migrate dev`

La base de datos de producción tiene migraciones aplicadas que no están en el historial local.  
Usar `migrate dev` detectaría un **drift** y pediría resetear la base de datos, **borrando todos los datos**.  
Por eso se usa `db push`, que sincroniza el schema directamente sin necesitar el historial de migraciones.