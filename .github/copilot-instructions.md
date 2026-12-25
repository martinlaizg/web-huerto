# Instrucciones del proyecto

- Todos los cambios en modelos de datos deben ser compatibles hacia atrás o adaptables. Antes de modificar un esquema, contrato de API, tipo persistido o formato de datos, considera cómo leerán datos antiguos las versiones actuales y futuras. Cuando sea necesario, añade migraciones, valores por defecto, campos opcionales, transformaciones o adaptadores que preserven los datos existentes y eviten rupturas de compatibilidad.
