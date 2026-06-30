# Carlos — Training Tracker App · Documento de diseño

**Fecha:** 2026-06-30
**Estado:** Aprobado para plan de implementación

## Propósito

PWA mobile-first para que Carlos revise su programa de hipertrofia de 12 semanas y
registre sus pesos desde el celular en medio del entrenamiento. El archivo
`carlos_program.json` es la **única fuente de verdad** de los datos del programa.

### Objetivos (v1)
1. **Ver la semana** — explorar el split de 5 días, entrar a un día, ver cada ejercicio con series × reps, peso objetivo, RPE, notas y video.
2. **Registrar una sesión** — marcar reps/peso/RPE reales por serie, nota de sesión, guardar.
3. **Ver historial** — nunca borrar sesiones; ver progreso por ejercicio en el tiempo.
4. **Mobile-first** — rápida, usable desde el celular (botones grandes, poco tecleo).
5. **Video por ejercicio** — demo embebida de YouTube al tocar cada ejercicio.

### Fuera de alcance (v2)
- Sugerencia automática de subir peso (regla de "tope del rango a RPE objetivo 2 sesiones seguidas").
- Recordatorios / notificaciones.
- Sincronización automática en la nube.

## Decisiones tomadas

| Decisión | Elección | Razón |
|----------|----------|-------|
| Plataforma | PWA instalable, offline-first | Mínima fricción; fiel a "mobile-first desde el gym"; sin tiendas ni servidor |
| Stack | React + Vite + Dexie (IndexedDB) + plugin PWA | Balance entre simplicidad hoy y poder crecer a v2; gráficas casi gratis |
| Video | Enlace de YouTube por ejercicio (campo `videoUrl`) | Liviano, sin almacenamiento, fácil de actualizar |
| Curaduría de video | Claude propone una demo por ejercicio (canales de técnica reconocidos); editable | Carlos no tiene que buscarlos |
| Persistencia | IndexedDB local + Exportar/Importar manual a JSON | Sin infraestructura; copia de seguridad real en manos del usuario |
| Día "de hoy" | Por secuencia (siguiente al `lastCompletedDay`), con selección manual disponible | La vida real desalinea el calendario |
| Semana/bloque actual | Selector manual 1-12; el bloque se deriva de la semana | Flexible ante desvíos del calendario |
| Idioma | UI en español; nombres de ejercicios en inglés | Como pide el README |

## Arquitectura

```
PWA (React + Vite, instalable, offline-first)
│
├── Datos del programa (solo lectura)
│   └── carlos_program.json  ← incluido en la app, fuente de verdad
│       (+ campo videoUrl por ejercicio)
│
├── Datos del usuario (lectura/escritura, IndexedDB vía Dexie)
│   ├── sessions[]   ← una entrada por sesión completada (logSchema)
│   └── appState     ← semana actual, último día hecho, ajustes
│
└── Capas
    ├── Carga del programa  → parsea y valida el JSON una vez
    ├── Almacén (Dexie)     → CRUD de sesiones + estado; nunca borra historial
    ├── Lógica de negocio   → día sugerido, bloque/rango por semana, prellenado
    └── UI (pantallas)      → React, mobile-first
```

### Principios invariantes
- **Unidades literales:** cada serie guarda su propio `unit` copiado del ejercicio. **Nunca** se convierte ni se calcula nada entre `kg`/`lb`/`bw`. El campo de unidad es de solo lectura en el log.
- **Historial inmutable:** las sesiones solo se agregan (append). No se editan ni borran sesiones pasadas en v1 (sí se edita la del día en curso antes de guardar).
- **El JSON manda:** targets, status, notas y videos salen del JSON. Lo registrado vive aparte en IndexedDB y se referencia por `exerciseId`.
- **Carga por RPE:** los working weights NO son 1RM; la app nunca calcula porcentajes a partir de ellos.

## Modelo de datos

### A) Programa (estático) — único cambio: añadir `videoUrl`
```jsonc
{
  "id": "d1-bench",
  "name": "Barbell Bench Press",
  "sets": 4, "repsMin": 8, "repsMax": 10,
  "weight": 70, "unit": "kg", "rpe": "7-8",
  "status": "set",
  "notes": "ALWAYS first, when fresh",
  "videoUrl": "https://youtube.com/watch?v=..."  // NUEVO
}
```
Todo lo demás del JSON se mantiene igual.

### B) Sesiones (IndexedDB, tabla `sessions`) — sigue `logSchema`
```jsonc
{
  "id": 1,                       // autoincrement Dexie
  "date": "2026-06-30",          // fecha real al guardar
  "day": 3, "dayName": "Legs",
  "week": 8,                     // de la semana seleccionada
  "block": "Intensity",          // derivado de la semana
  "entries": [
    {
      "exerciseId": "d3-squat",
      "sets": [
        { "reps": 8, "weight": 80, "unit": "kg", "rpe": 7 },
        { "reps": 8, "weight": 80, "unit": "kg", "rpe": 8 }
      ],
      "notes": ""
    }
  ],
  "sessionNotes": "Cómo me sentí / sueño / energía"
}
```

### C) Estado de la app (IndexedDB, tabla `appState`, fila única)
```jsonc
{
  "currentWeek": 8,        // editable con selector 1-12
  "lastCompletedDay": 2,   // para sugerir el siguiente día
  "settings": { }          // espacio para el futuro
}
```

### Prellenado al abrir el log de un ejercicio
- Peso → `weight` del ejercicio; si es `null`, campo vacío resaltado (a calibrar).
- `unit` → copiado del ejercicio, **no editable**.
- reps/RPE → vacíos; placeholder muestra el target ajustado al bloque actual (ej. "8-10 reps @ RPE 7-8").
- Nº de series → del campo `sets`, con opción de añadir/quitar serie en el momento.

### Derivación de bloque por semana
| Semanas | Bloque | RPE | Rango reps |
|---------|--------|-----|------------|
| 1-4 | Volume | 7-8 | 8-12 |
| 5-8 | Intensity | 8-9 | 6-10 |
| 9-11 | Heavy | 9 | 4-6 |
| 12 | Deload | 5-6 | 8-10 |

## Pantallas

### 1. Home
- Cabecera: **Semana N · Bloque · RPE · rango reps** (selector de semana 1-12 tocable).
- Tarjeta grande **"Empezar sesión de hoy → Día X: Nombre"** (sugerido por secuencia).
- Acceso a los 5 días del split.
- Botones **Exportar / Importar historial**.
- Nota discreta: *"Zona 2, 20-25 min después de cada sesión"*.

### 2. Day view
- Lista de ejercicios en orden; cada uno tarjeta grande:
  - Nombre · `sets × repsMin-repsMax @ RPE` · peso objetivo con unidad.
  - **Badge de status**: `set` (neutro), `calibrate` (ámbar), `reduce` (rojo).
  - Ícono ▶ para ver el video; notas del ejercicio.
- Botón **"Registrar este día"**.

### 3. Log view (pantalla del gym)
- Un ejercicio a la vez (navegación siguiente/anterior), tap targets grandes.
- Por serie: **reps | peso | RPE**, con unidad fija al lado.
- Pesos prellenados; `null` = vacío resaltado ámbar.
- Botón +/− serie; nota por ejercicio.
- Al final: **nota de sesión** → **Guardar**.
- Al guardar: fija `date` (fecha real), `week`, `block` (derivado), actualiza `lastCompletedDay`, hace append. No sobrescribe nada anterior.

### 4. Exercise history
- Elegir ejercicio → **gráfica de línea**: peso y reps top por sesión en el tiempo.
- Lista de sesiones debajo (fecha, series, RPE, notas).

## Manejo de errores
- **JSON inválido/ausente** → validación al cargar; mensaje claro, no rompe.
- **IndexedDB no disponible** → aviso de que no se guardará; navegación en modo lectura.
- **Import de archivo corrupto** → validar antes de escribir; no toca historial existente; avisa.
- **Import sobre historial existente** → **fusiona** por `id`/fecha (no reemplaza); omite duplicados.
- **Entradas a medias** → borrador local del día en curso para no perder lo tecleado.
- **Sin internet** → app y datos funcionan; solo el video de YouTube requiere conexión (aviso si no carga).

## Pruebas
**Unit tests (lógica de negocio — prioridad):**
- Derivar bloque + rango/RPE desde la semana (1-12), incluidos los bordes (4/5, 8/9, 11/12).
- Sugerir siguiente día según `lastCompletedDay` (incluye envoltura 5 → 1).
- Prellenado de pesos, incluido `weight: null` → vacío.
- **Las unidades nunca se convierten** (test explícito kg/lb/bw).
- Append de sesión + fusión en import sin perder historial.

**Almacén Dexie:** guardar/leer sesión; no sobrescribir historial.

**UI:** prueba manual en el celular (mobile-first) + render de pantallas clave.
