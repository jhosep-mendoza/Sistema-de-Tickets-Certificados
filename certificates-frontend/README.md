# Módulo de Certificados — Frontend

Implementación completa del módulo de certificados para el sistema de tickets.
Stack: React + TypeScript + Zustand + TanStack Query + Tailwind (clases CSS custom)

---

## Estructura de archivos

```
src/modules/certificates/
├── index.ts                          ← Barrel export
├── router.integration.example.ts    ← Cómo agregar al router
├── pages/
│   ├── CertificateDesigner.tsx      ← Parte 1: Canvas drag & drop
│   └── CertificateSender.tsx        ← Parte 2: Envío masivo
├── components/
│   ├── CanvasField.tsx              ← Elemento arrastrable del canvas
│   ├── ToolbarPanel.tsx             ← Panel de propiedades del campo
│   └── PreviewModal.tsx             ← Vista previa PDF
├── hooks/
│   ├── useCertificateDesigner.ts    ← Zustand store del canvas
│   └── useCertificateSender.ts      ← Lógica de envío + polling
├── api/
│   └── certificates.api.ts          ← Llamadas Axios al backend
├── types/
│   └── certificate.types.ts         ← Tipos TypeScript
├── utils/
│   └── nanoid.ts                    ← Generador de IDs únicos
└── styles/
    └── certificates.css             ← Estilos del módulo
```

---

## Setup en 3 pasos

### 1. Copiar el módulo

Coloca toda la carpeta `certificates/` dentro de `src/modules/` de tu proyecto.

### 2. Agregar variable de entorno (opcional)

En tu `.env.local`:
```env
VITE_API_URL=http://localhost:3000/api
```

Si no se define, por defecto apunta a `http://localhost:3000/api`.

### 3. Agregar rutas al router

```tsx
// En tu archivo de rutas (React Router v6)
import { CertificateDesigner, CertificateSender } from '../modules/certificates';

// Agrega dentro de <Routes>:
<Route path="/certificates/designer" element={<CertificateDesigner />} />
<Route path="/certificates/send"     element={<CertificateSender />} />
```

### 4. Asegúrate de tener QueryClientProvider

El módulo usa TanStack Query. Si ya lo tienes configurado en tu `main.tsx` o `App.tsx`, no hay nada más que hacer.

```tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
const queryClient = new QueryClient();

// En tu App o main:
<QueryClientProvider client={queryClient}>
  {/* ... */}
</QueryClientProvider>
```

---

## Funcionalidades

### Parte 1 — Diseñador de Certificados (`/certificates/designer`)

- ✅ Canvas drag & drop con eventos nativos del DOM (sin librerías)
- ✅ Subida de imagen de fondo (base64)
- ✅ 6 variables dinámicas: nombre, email, CI, agencia, teléfono, fecha
- ✅ Edición por campo: posición XY, fuente, tamaño, color, negrita, cursiva, alineación
- ✅ Guardar / cargar plantillas desde el backend
- ✅ Vista previa PDF con datos reales de asistentes
- ✅ Indicador de cambios sin guardar

### Parte 2 — Envío Masivo (`/certificates/send`)

- ✅ Estadísticas en tiempo real: total / pendientes / enviados / cupo diario
- ✅ Selector de plantilla antes de enviar
- ✅ Alerta visual cuando los pendientes superan el límite diario (300)
- ✅ Barra de progreso con polling cada 12 segundos
- ✅ Estimación de tiempo restante (~10s por email)
- ✅ Tabla de asistentes con tabs Pendientes / Enviados
- ✅ Vista previa por asistente individual desde la tabla
- ✅ Historial de envíos con estado (enviado / error)
- ✅ Diálogo de confirmación antes del envío masivo

---

## Notas técnicas

- El envío masivo responde con **202 Accepted** inmediatamente. El proceso corre en background en el servidor. El frontend hace polling a `/api/certificates/logs` cada 12 segundos para seguir el progreso.
- Las coordenadas del drag & drop se almacenan en píxeles absolutos en el Zustand store y se persisten como JSON en el backend.
- El canvas NO usa librerías externas para drag & drop (solo `onMouseDown/Move/Up` del DOM).
- Los estilos usan CSS custom properties (`:root`) para theming y NO dependen de clases Tailwind (para evitar conflictos con el compilador del proyecto existente).
