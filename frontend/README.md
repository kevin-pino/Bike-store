# BikeStore Frontend

Interfaz de BikeStore creada con React y Vite. Incluye catálogo, cuentas, carrito, checkout simulado y administración de la tienda.

## Requisitos
- Node.js 20+
- API de BikeStore ejecutándose en `http://localhost:3000`
- Base de datos MySQL `bikestore` configurada con `../SQL/bikestore.sql`

## Instalar y ejecutar

```bash
npm install
npm run dev
```

Frontend: `http://localhost:5173`

## Estructura reutilizada
- `components`: navegación, formulario y tarjetas del catálogo.
- `context`, `hooks`, `services`: sesión y comunicación con la API.
- `pages`: catálogo, inicio de sesión y registro.
- `utils`: sesión, formato de precio y rutas de imágenes.


El carrito se guarda en `sessionStorage` del navegador. Al confirmar el checkout, la API valida precios y existencias y registra la venta junto con un pago simulado. No procesa tarjetas ni cuentas reales.

El formulario de productos permite cargar una imagen principal y hasta seis imágenes adicionales; la ficha del catálogo las presenta en una galería vertical.


Los administradores cuentan con vistas de dashboard, gestión de usuarios y edición de banners. La información de banners se conserva en `backend/data/banners.json`; las imágenes se guardan en `backend/uploads/banners`. El reporte se puede descargar como CSV compatible con Excel o imprimirse/guardarse como PDF desde el diálogo del navegador.

El registro no requiere confirmar el correo. La recuperación consulta el correo en la base de datos y permite establecer una nueva contraseña cuando la cuenta existe.
