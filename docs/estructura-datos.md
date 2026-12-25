# Estructura de datos y esquemas de importación

Este documento describe el modelo usado por Huerto Autoconsumo, el formato de importación de cultivos y el formato de copias de seguridad.

## Modelo general

La aplicación usa SQLite mediante Drizzle. Los datos se organizan en tres entidades principales:

```text
Cultivo 1 --- N Plantación 1 --- N HitoTarea
```

- Un cultivo define la información agronómica reutilizable.
- Una plantación representa una instancia concreta de un cultivo en una semana de inicio.
- Los hitos/tareas son las acciones generadas para una plantación.

## Cultivo

### Campos

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---:|---|
| `id` | string (UUID) | Sí | Identificador único. Se genera al crear/importar el cultivo. |
| `nombre` | string | Sí | Nombre visible del cultivo. |
| `familia` | string | Sí | Familia botánica. |
| `modo_inicio` | `semillero` o `directa` | Sí | Forma de iniciar el cultivo. |
| `semanas_optimas_siembra` | number[] | No | Semanas ISO recomendadas, entre 1 y 52. |
| `duracion_semillero` | number | No | Semanas en semillero. Solo aplica a `semillero`. |
| `duracion_crecimiento` | number | No | Semanas de crecimiento. |
| `duracion_cosecha` | number | No | Semanas de cosecha. |
| `tareas_mantenimiento` | TareaMantenimiento[] | No | Tareas recurrentes o puntuales asociadas al cultivo. |

### Tareas de mantenimiento

Una tarea puede ser recurrente o puntual. El campo `tipo` determina qué valor adicional se utiliza.

#### Tarea recurrente

```json
{
  "tarea": "Tutorado y poda",
  "tipo": "recurrente",
  "frecuencia_semanas": 2
}
```

- `frecuencia_semanas` debe ser un entero mayor que cero.
- El planificador genera tareas desde el trasplante o siembra directa y hasta el final de la cosecha.
- Cada nueva aparición se calcula sumando la frecuencia.

#### Tarea puntual

```json
{
  "tarea": "Aclareo",
  "tipo": "puntual",
  "semana_desde_inicio": 3
}
```

- `semana_desde_inicio` debe ser un entero entre 1 y 52.
- `1` representa la semana de inicio de la plantación.
- Se genera una sola tarea en esa semana relativa.

### Compatibilidad hacia atrás

El campo `mantenimiento_recurrentes` sigue aceptándose como alias legado. Las entradas antiguas sin `tipo` se adaptan automáticamente:

- Si contienen `semana_desde_inicio`, se interpretan como puntuales.
- Si contienen `frecuencia_semanas`, se interpretan como recurrentes.

La API responde con `tareas_mantenimiento` y también conserva `mantenimiento_recurrentes` para compatibilidad con clientes antiguos.

En SQLite existen ambas columnas:

- `tareas_mantenimiento`: estructura general vigente.
- `mantenimiento_recurrentes`: columna legacy sincronizada.

La migración normaliza los datos existentes y copia el contenido al campo nuevo sin eliminar el antiguo.

## Plantación

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---:|---|
| `id` | string (UUID) | Sí | Identificador único de la plantación. |
| `cultivo_id` | string (UUID) | Sí | Referencia al cultivo. |
| `anio` | number | Sí | Año ISO de inicio. |
| `semana_inicio` | number | Sí | Semana ISO de inicio, entre 1 y 52. |
| `estado` | `activa`, `finalizada` o `cancelada` | Sí | Estado actual. |

La API de consulta añade datos derivados del cultivo:

- `cultivo_nombre`
- `cultivo_familia`
- `cultivo_modo`

## Hito o tarea

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---:|---|
| `id` | string (UUID) | Sí | Identificador único. |
| `plantacion_id` | string (UUID) | Sí | Referencia a la plantación. |
| `semana_objetivo` | number | Sí | Semana ISO objetivo. |
| `anio_objetivo` | number | Sí | Año ISO objetivo. |
| `tipo_accion` | `siembra`, `trasplante`, `mantenimiento` o `cosecha` | Sí | Tipo de acción. |
| `descripcion` | string | Sí | Texto descriptivo de la tarea. |
| `completado` | boolean | Sí | Estado de realización. |

La API de tareas añade `cultivo_nombre` y `cultivo_familia` mediante las relaciones de plantación y cultivo.

## Esquema de importación de un cultivo

El endpoint `POST /api/cultivos/import` recibe el contenido YAML o JSON en el campo `template`:

```json
{
  "template": "cultivo:\n  nombre: Pimiento de Padrón\n  familia: Solanáceas"
}
```

El contenido puede usar `cultivo` como contenedor opcional.

### Ejemplo YAML recomendado

```yaml
cultivo:
  nombre: "Pimiento de Padrón"
  familia: "Solanáceas"
  modo_inicio: "semillero"
  semanas_optimas_siembra: [9, 10, 11, 12]
  duracion_semanas:
    semillero: 8
    crecimiento: 8
    cosecha: 8
  tareas_mantenimiento:
    - tarea: "Tutorado y poda"
      tipo: "recurrente"
      frecuencia_semanas: 2
    - tarea: "Aclareo"
      tipo: "puntual"
      semana_desde_inicio: 3
```

### Ejemplo JSON recomendado

```json
{
  "cultivo": {
    "nombre": "Pimiento de Padrón",
    "familia": "Solanáceas",
    "modo_inicio": "semillero",
    "semanas_optimas_siembra": [9, 10, 11, 12],
    "duracion_semanas": {
      "semillero": 8,
      "crecimiento": 8,
      "cosecha": 8
    },
    "tareas_mantenimiento": [
      {
        "tarea": "Tutorado y poda",
        "tipo": "recurrente",
        "frecuencia_semanas": 2
      },
      {
        "tarea": "Aclareo",
        "tipo": "puntual",
        "semana_desde_inicio": 3
      }
    ]
  }
}
```

### Reglas de normalización

- `nombre` y `familia` son obligatorios.
- `modo_inicio` admite `semillero` o `directa`; cualquier otro valor se adapta a `semillero`.
- `semanas_optimas_siembra` debe ser una lista. Los valores se convierten a número y se conservan solo los enteros entre 1 y 52.
- Las duraciones ausentes se convierten a `0`.
- Para `modo_inicio: directa`, `duracion_semillero` se fuerza a `0`.
- `tareas_mantenimiento` tiene prioridad sobre `mantenimiento_recurrentes`.
- Las tareas cuyo texto empieza por `riego` se excluyen de la planificación automática.
- El identificador `id` se genera automáticamente con UUID.

### Formato legado de mantenimiento

Los formatos antiguos siguen siendo válidos:

```yaml
mantenimiento_recurrentes:
  - tarea: "Tutorado y poda"
    frecuencia_semanas: 2
```

También se adapta una entrada puntual antigua si contiene `semana_desde_inicio` sin `tipo`.

## API de creación y edición de cultivos

### Crear

`POST /api/cultivos`

El cuerpo usa la estructura general del cultivo:

```json
{
  "nombre": "Pimiento de Padrón",
  "familia": "Solanáceas",
  "modo_inicio": "semillero",
  "semanas_optimas_siembra": [9, 10, 11, 12],
  "duracion_semillero": 8,
  "duracion_crecimiento": 8,
  "duracion_cosecha": 8,
  "tareas_mantenimiento": [
    {
      "tarea": "Tutorado y poda",
      "tipo": "recurrente",
      "frecuencia_semanas": 2
    }
  ]
}
```

El servidor genera el `id` y devuelve el cultivo normalizado.

### Editar

`PUT /api/cultivos/:id`

Los campos enviados sustituyen los existentes. Las tareas se normalizan antes de guardarse.

### Consultar

`GET /api/cultivos`

Devuelve cultivos con:

- `semanas_optimas_siembra` como array.
- `tareas_mantenimiento` como array normalizado.
- `mantenimiento_recurrentes` como alias legacy.

## Copias de seguridad

Endpoint:

```text
POST /api/copias-seguridad/importar
```

Formato requerido:

```json
{
  "formato": "huerto-autoconsumo",
  "version": 1,
  "catalogo": [],
  "plantaciones": [],
  "tareas": []
}
```

### Reglas de restauración

- `formato` debe ser `huerto-autoconsumo`.
- `version` debe ser `1`.
- `catalogo`, `plantaciones` y `tareas` deben ser arrays.
- Las referencias entre IDs deben ser válidas.
- La restauración reemplaza todos los datos actuales dentro de una transacción.
- `tareas_mantenimiento` tiene prioridad sobre `mantenimiento_recurrentes`.
- Los datos legacy se normalizan antes de restaurarse.

## Convenciones

- Los años y semanas siguen el calendario ISO, aunque el cálculo interno usa semanas consecutivas de 52 unidades.
- `semana_desde_inicio` es relativa a la plantación, no una semana calendario.
- `frecuencia_semanas` define el intervalo entre tareas recurrentes.
- Los cambios de estructura deben mantener lectura de formatos antiguos o incluir adaptación explícita.
