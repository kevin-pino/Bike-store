# BikeStore Backend

API didáctica de BikeStore construida con Express y MySQL. Conserva la autenticación JWT y bcrypt del proyecto base.

## Preparar la base de datos

Ejecuta `../SQL/bikestore.sql` en MySQL Workbench para crear el esquema relacional actual y sus categorías iniciales. El script usa `CREATE TABLE IF NOT EXISTS` e `INSERT IGNORE`: se puede volver a ejecutar sobre esta instalación sin borrar ni reemplazar datos. Para actualizar esquemas antiguos con columnas diferentes, prepara una migración específica y una copia de seguridad antes de aplicarla.

Después de crear la base de datos, ejecuta `../SQL/catalogo_semilla.sql` en MySQL Workbench para cargar la semilla de 21 productos (tres por categoría), con sus imágenes, precios y existencias. El archivo se puede ejecutar más de una vez sin duplicar los productos. Como alternativa para desarrollo local, puedes usar `npm run seed:catalog`.

Las imágenes de productos y categorías forman parte del repositorio. Para restaurar el catálogo en otro equipo, conserva esas carpetas al clonar, ejecuta `../SQL/bikestore.sql` y después `npm run seed:catalog` desde `backend`.

El esquema aplica 1FN, 2FN y 3FN a los datos del catálogo: cada producto referencia una categoría y una marca por ID; las imágenes se guardan en una relación 1:N y el backend mantiene una sola imagen principal por producto dentro de una transacción. MySQL guarda únicamente la URL relativa de cada imagen de producto (`/uploads/productos/...`); los archivos se guardan en el servidor y nunca como datos binarios. Los banners administrables se guardan en `data/banners.json`, también con una URL y no con el contenido de la imagen. Conserva ese archivo al desplegar o respaldar el backend. Los cobros se separan en `pagos`, relacionados con la venta, para guardar monto, medio, estado, fecha y referencia opcional. El checkout actual registra el medio `PAGO_SIMULADO`; no se conecta ninguna pasarela. El modelo sigue como atributo del producto porque no hay una dependencia funcional independiente definida para un catálogo de modelos. El nombre y el precio unitario de cada detalle de venta son instantáneas históricas. El subtotal de línea se calcula como precio por cantidad; el total de la venta se conserva como el importe total de la compra.

## Variables de entorno

Copia `.env.example` como `.env`, configura las credenciales locales de MySQL y cambia `JWT_SECRET` por una clave segura de desarrollo. El `.env` no debe compartirse ni versionarse.

## Instalar y ejecutar

Requiere Node.js 20 o superior (usa `fetch` integrado para el proveedor de correo).

```bash
npm install
npm run dev
```

API: `http://localhost:3000`

## Rutas disponibles en esta etapa

Públicas:
- `GET /api/health`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/productos`
- `GET /api/productos/:id`

Solo administrador:
- `GET /api/productos/admin/all`
- `POST /api/productos`
- `PUT /api/productos/:id`
- `PATCH /api/productos/:id/estado`

Las imágenes aceptadas son JPG, PNG o WebP, con un tamaño máximo de 2 MB cada una. Cada producto puede tener una imagen principal y hasta seis imágenes adicionales.


## Carrito y compra simulada

El carrito se conserva en `sessionStorage` por cuenta dentro de la pestaña del navegador; sobrevive a recargas y se elimina al cerrar la pestaña/sesión. Agregar, cambiar cantidades o quitar productos no consulta la base de datos. Al confirmar el checkout, el servidor vuelve a consultar precios y existencias, registra la venta, un pago simulado aprobado y sus detalles, y descuenta el inventario dentro de una transacción.

Solo clientes autenticados:
- `POST /api/pedidos/checkout`
- `GET /api/pedidos` para consultar las ventas propias con sus detalles.

Los campos de cuenta del checkout son de demostración y no se almacenan. No se conecta ninguna pasarela de pago real.




## Administración

Solo administradores pueden consultar el dashboard, exportar el informe Excel-compatible (CSV) y buscar o gestionar cuentas.
- `GET /api/dashboard?desde=AAAA-MM-DD&hasta=AAAA-MM-DD&categoria=...`
- `GET /api/dashboard/exportar?desde=AAAA-MM-DD&hasta=AAAA-MM-DD&categoria=...`
- `GET /api/usuarios?busqueda=...`
- `PATCH /api/usuarios/:id/rol`
- `PATCH /api/usuarios/:id/estado`

El esquema añade el estado activo de los usuarios mediante una migración idempotente.

## Registro y recuperación de contraseña

El registro valida el formato del correo y que no esté repetido, pero no confirma que el buzón exista. La cuenta queda activa inmediatamente y se puede usar ese mismo correo y contraseña para iniciar sesión.

Para restablecer la contraseña, `POST /api/auth/recuperar-contrasena` consulta si el correo pertenece a una cuenta activa. Si existe, el formulario permite escribir y guardar la contraseña nueva mediante `POST /api/auth/restablecer-contrasena`. No requiere servicio de correo.

Este flujo didáctico no prueba la identidad de quien solicita el cambio: cualquier persona que conozca el correo registrado puede cambiar esa contraseña. Las tablas de tokens que pudieran existir de una versión anterior se conservan, pero ya no se utilizan. Al volver a ejecutar el esquema, las cuentas pendientes de confirmación de esa versión se activan una sola vez; el esquema no elimina tablas ni datos.
