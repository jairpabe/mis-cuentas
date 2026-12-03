# Mis Cuentas

App sencilla para registrar ingresos diarios y egresos, con balance mensual y respaldo en Google Sheets.

**Abrir la app:** https://jairpabe.github.io/mis-cuentas/

## Qué hace

- **Ingresos:** calendario del mes; toca un día y anota lo que ganaste.
- **Egresos:** descripción, valor y día.
- **Resumen:** balance neto, promedio por día, mejor día, egresos por concepto y últimos 6 meses.
- **Respaldo:**
  - 7 copias diarias en el dispositivo.
  - Sincronización con Google Sheets, que guarda también 7 copias diarias.
  - Descarga e importación de un archivo `.json`, compatible con los datos de MI LANCHA.

Los datos **no** se guardan en este repositorio: viven en tu navegador y en tu hoja de Google.

## Configurar el respaldo en Google Sheets

1. Crea una hoja de cálculo en Google Sheets.
2. Ve a **Extensiones → Apps Script**, borra lo que haya y pega el contenido de [`Code.gs`](Code.gs).
3. (Opcional) Pon una clave en `CLAVE`. Si la dejas vacía, la URL secreta del script es la que protege tus datos: no la compartas ni la subas a GitHub.
4. **Implementar → Nueva implementación → Aplicación web**. Ejecutar como: *Yo*. Quién tiene acceso: *Cualquier usuario*. Autoriza los permisos.
5. Copia la URL que termina en `/exec`.
6. En la app, abre **Respaldo**, pega la URL y toca **Conectar y respaldar**.

La hoja tendrá estas pestañas:

- **Resumen**, **Ingresos** y **Egresos**, para leer.
- **Datos**, con el respaldo completo. No la edites.
- **Copias**, con los últimos 7 días.
