# Alquileres

Gestión inmobiliaria con Flask/PostgreSQL y React/Vite.

## Acceso

Administrador inicial local: usuario `pako`, correo `nicolasdelfino585@gmail.com`. La contraseña inicial se entregó en el chat y se almacena como hash; no se restablece al reiniciar.

El registro web pide usuario, correo y contraseña, sin código ni verificación previa. Las cuentas registradas son empleados: por ahora pueden consultar propiedades, sin modificar datos ni acceder a finanzas, propietarios o configuración. El administrador accede al sistema completo. Los permisos de empleados se aplican también en el backend.

La recuperación sigue disponible desde **Olvidé mi contraseña**; el envío real requiere un remitente configurado.

## Correo del sistema (administrador, una sola vez)

Con la aplicación abierta localmente:

1. Abrí http://localhost:5173/configurar-correo.
2. Configurá el Gmail desde el que el sistema enviará sus mensajes. Google requiere una contraseña de aplicación del remitente; el enlace para generarla está en la pantalla.
3. Guardá la configuración del remitente.
4. Tocá **Guardar y enviar prueba** y comprobá que el mail llegó, también en spam.

Las credenciales quedan cifradas y no se muestran al volver a abrir la pantalla. Los correos se procesan automáticamente; no hay que abrir una terminal adicional ni ejecutar un worker. Si cambiás el remitente, guardá su nueva credencial desde esta misma pantalla.

Para crear cuentas adicionales, usar **Crear una cuenta** en el login y elegir usuario, correo y contraseña. No se pide código.

En producción, la configuración de correo es accesible solo a administradores desde el menú. La configuración sin iniciar sesión está habilitada únicamente en desarrollo y desde el propio equipo, con controles de origen y host.

## Desarrollo

El backend se inicia con `python run.py` desde `backend`, con su entorno Python activo y dependencias de `requirements.txt`. Para previsualizar comprobantes PDF necesita `pdfinfo` y `pdftoppm` (paquete `poppler-utils`). El inicio local aplica las migraciones pendientes. PostgreSQL debe estar iniciado y `backend/.env` debe contener `DATABASE_URL` y `JWT_SECRET_KEY`.

El frontend se inicia con `npm run dev` desde `frontend` después de instalar sus dependencias. Consulta http://localhost:5000/api por defecto.

El detalle del despliegue futuro está en [PRODUCTION.md](PRODUCTION.md).

## Validación

Backend: `venv/bin/python -m unittest discover -s tests` desde `backend`. Frontend: `npm run build` desde `frontend`.

Las pruebas automáticas simulan SMTP y no envían correos reales. Las pruebas de concurrencia requieren una base PostgreSQL descartable `codex_rental_test*` indicada en `RENTAL_TEST_DATABASE_URL`.

## Módulos operativos

La definición de pantallas, campos obligatorios/opcionales y reglas está en [MODULOS_PAKO.md](MODULOS_PAKO.md). La navegación incluye propiedades, personas y garantes, contratos, cobros, liquidaciones, gastos, pendientes, resultados, ventas y consulta del Excel original.

Las nuevas tablas se aplican al iniciar el backend local con `run.py`. En producción, ejecutar la migración como paso de despliegue con backup previo. Respaldar también `backend/instance/documents`, `backend/instance/planillas` y la clave de cifrado; estos archivos privados no se guardan en Git.

## Revisión de mensualidades

En Alquileres y cobros, **Generar mensualidades** abre una vista previa con inmueble, inquilino, período, vencimiento, alquiler, servicios y total antes de guardar. **Cancelar** no genera movimientos. La confirmación comprueba que los datos no hayan cambiado; las mensualidades existentes no se duplican. El botón individual **Generar mes** abre su formulario y muestra el total con el alquiler calculado y los servicios antes de confirmar. Generar una mensualidad no registra un cobro.

## Índices oficiales y comisión inicial

Desde la ficha del contrato, **Aumentos → Aplicar aumento** permite consultar IPC nacional (INDEC, distribuido por Datos Argentina) o ICL diario (BCRA). Revisar las fechas y meses según el contrato; **Consultar y calcular** prepara una vista previa y **Confirmar aumento** la aplica. La consulta vence en 30 minutos. Datos faltantes o fuente no disponible bloquean el cálculo; no se reemplazan por otra fecha. Los índices consultados y su fuente quedan guardados. No hay aplicación desatendida de aumentos. La carga manual sigue disponible como alternativa explícita.

La pestaña **Comisión inicial** registra lo acordado por cerrar un contrato, quién lo paga y sus cobros parciales. Es independiente de **Administración (%)**, del alquiler y de las liquidaciones al propietario. Solo los cobros no anulados aparecen como ingreso en Resultados, según fecha y moneda. No emite comprobantes fiscales ni realiza transferencias bancarias.

El inicio local con `python run.py` aplica la nueva migración. En producción, respaldar y ejecutar migraciones como paso de despliegue. La consulta de índices requiere salida HTTPS a `api.bcra.gob.ar` y `apis.datos.gob.ar`, con certificados TLS válidos; no se desactiva la verificación de certificados.

Al cargar el contrato se puede definir cómo cobrar un aumento intermedio o dejar la decisión para cuando se prepare. En **Aumentos → Aplicar aumento**, ingresar fecha y método (porcentaje acordado, importe o índice) y calcular. Primero se muestra el nuevo alquiler. Solo si la fecha cae dentro de una mensualidad se elige cómo cobrar la transición, con fechas e importes calculados por el servidor para cada alternativa. Consultar no aplica el aumento; confirmar usa la vista previa elegida y conserva las comprobaciones de vigencia, mensualidades registradas y vencimiento de la consulta.

Los aumentos admiten fechas intermedias. Antes de confirmar se muestra cómo afecta al cobro según la regla pactada (proporcional por días reales, período completo o próximo período). El contrato permite mes calendario o períodos desde su día de inicio; las mensualidades ya registradas quedan protegidas. Requiere migración `b85fa1d968bc`. Demo local: `/contratos?ficha=28`, aumento manual del 20% desde el 15/04/2026, proporcional: renta $300.000 → $360.000; abril $332.000.
