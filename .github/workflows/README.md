# Neuquén Ahorra — primera versión

## Requisitos
- Node.js 20 o superior
- npm

## Ejecutar
```bash
npm install
npm run dev
```
Abrí la URL local que informa Vite.

## Compilar para publicar
```bash
npm run build
```
El sitio compilado queda en `dist/`.

## Qué incluye
- Web responsive para celulares y escritorio.
- Búsqueda, filtros por categoría y comercio, ordenamiento.
- Panel de gestión básico para cargar y eliminar ofertas.
- Persistencia local en el navegador (`localStorage`).

## Importante antes de publicarla
Esta es una demo funcional de interfaz. El panel no tiene autenticación ni base de datos compartida; los datos se guardan solo en el navegador donde se cargan. No hay todavía integraciones automáticas con supermercados. Para producción hay que agregar backend, base de datos, usuarios/roles, auditoría de precios, fuentes autorizadas y tareas de actualización. No se debe publicar ninguna oferta como verificada sin comprobar precio, sucursal, condiciones y vigencia.

## Próxima etapa recomendada
1. Backend y base de datos (por ejemplo, Supabase).
2. Acceso seguro para administrador y comercios.
3. Importación desde fuentes oficiales/autorizadas y revisión de cambios.
4. PWA/Android con Capacitor y generación de APK firmada.
