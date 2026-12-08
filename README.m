# AppCenar

Este es mi proyecto final de **Programación Web** en el ITLA. La verdad me gustó mucho esta materia, y este proyecto fue donde más aprendí, porque tuve que juntar todo lo que vimos en el cuatrimestre en una sola aplicación de verdad.

**Keyther Minyety** · Matrícula **2025-1998** · Proyecto individual

**Ver la app en línea:** https://appcenar-production-98454b76.up.railway.app

---

## ¿De qué trata?

AppCenar es una app de pedidos a domicilio, algo parecido a PedidosYa o Uber Eats, pero hecha por mí. Tiene cuatro tipos de usuario:

- **Cliente:** busca comercios por tipo (restaurantes, supermercados, farmacias), arma su pedido en el carrito, elige a qué dirección se lo llevan y puede ver sus pedidos y guardar sus comercios favoritos.
- **Comercio:** maneja sus categorías y productos, ve los pedidos que le llegan y le asigna un delivery a cada uno.
- **Delivery:** ve los pedidos que le asignaron, la dirección de entrega y marca el pedido como completado cuando lo entrega.
- **Administrador:** tiene un dashboard con los números del sistema, puede activar o inactivar usuarios, cambiar el ITBIS y manejar los tipos de comercio y los demás administradores.

## Usuarios para probar

Ya dejé la app con datos cargados para que se pueda probar de una vez:

| Rol | Usuario | Contraseña |
|---|---|---|
| Administrador | `admin` | `Admin123!` |
| Comercio | `pizzeria`, `burger`, `supermercado`, `farmacia` | `Demo123!` |
| Delivery | `delivery1`, `delivery2` | `Demo123!` |
| Cliente | `cliente1`, `cliente2` | `Demo123!` |

Un recorrido rápido: entra como `cliente1` y haz un pedido, después entra como el comercio al que le pediste y asígnale un delivery, y por último entra como ese delivery y complétalo.

## Con qué lo hice

- **Node.js y Express**, siguiendo el patrón **MVC** (modelos, vistas y controladores en carpetas separadas).
- **MongoDB Atlas** con **Mongoose** para guardar los datos.
- **Handlebars** para las vistas, todas usando el mismo `layout.hbs`, y **Bootstrap** para el diseño. Los colores y el logo los escogí yo: azul, morado, naranja y verde.
- **express-session** para el login, guardando las sesiones en MongoDB.
- **express-validator** para validar los formularios del lado del servidor.
- **Multer** para subir las fotos de perfil, los logos y las imágenes de los productos.
- **Nodemailer** para los correos de activación de cuenta y de recuperar contraseña.
- **dotenv** y **cross-env** para tener dos ambientes, `development` y `qa`, cada uno con su propia base de datos.
- **Railway** para publicarlo.

## Cosas que me costaron (y cómo las resolví)

- **Los correos en Railway:** en mi computadora funcionaban, pero al subirlo dejaron de llegar. Investigando, vi que Railway bloquea el envío de correos por SMTP en el plan gratis, así que configuré Nodemailer para que envíe por la API de **Brevo** usando HTTPS.
- **Asignar el delivery:** tenía que buscar un delivery que estuviera activo y libre, marcarlo como ocupado y que no se le asignaran dos pedidos a la vez. Cuando completa el pedido, vuelve a quedar disponible.
- **El historial de pedidos:** cada pedido guarda una copia del nombre, precio y foto de los productos. Así, si el comercio cambia un precio después, los pedidos viejos se siguen viendo como fueron.
- **Las imágenes en Railway:** se borraban cada vez que volvía a subir el proyecto, hasta que le agregué un **Volume** para guardarlas.

## Cómo está organizado

```
config/        conexión a MongoDB, Multer y datos iniciales (admin e ITBIS)
models/        los modelos (la M de MVC)
views/         las vistas .hbs (la V), con una carpeta por cada rol
controllers/   la lógica de cada módulo (la C)
routes/        las rutas de cada rol
middlewares/   validar la sesión, el rol, los formularios y las imágenes
validators/    las reglas de validación
services/      el envío de correos
utils/         funciones