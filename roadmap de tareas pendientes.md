# Roadmap de tareas pendientes

Actualizado: 17/11/2026.

**Versión consolidada: 57 capturas analizadas.** La lista de ejecución definitiva está al final; reemplaza el orden provisional de la tanda 01. El alcance de este trabajo es planificación, sin implementación funcional.

**Modelo comercial aclarado por el usuario:** cada inmobiliaria tendrá su instalación independiente y su propia base de datos. No se propone convertir esta aplicación en una plataforma compartida con empresas dentro de la misma base. Escalar a muchos clientes significa poder instalar, configurar, actualizar, supervisar y respaldar muchas instalaciones del mismo producto, sin mantener una versión de código diferente para cada cliente.

## Objetivo y forma de trabajar

Mejorar Bricks Bienes Raíces tomando ideas útiles de una demo de gestión inmobiliaria, conservando nuestro estilo y las funciones propias que ya sirven. Se excluye todo lo relacionado con IA.

- Analizar cada tanda, agregar evidencia y evitar tareas duplicadas.
- Elegir una tarea, acordar su alcance, implementarla y comprobarla antes de pasar a la siguiente.
- Esta lista contiene propuestas: su inclusión no significa que esté aprobada su implementación.
- Conservar barra lateral oscura, acentos verdes, tipografía, tarjetas, formularios y diálogos actuales. Usar los componentes existentes.
- Mantener permisos en backend y frontend, separar monedas y conservar historial de movimientos y anulaciones.
- No incorporar sucursales, portales ni módulos grandes únicamente porque aparecen en un menú de la demo.

Estados: **Pendiente de elegir**, **En curso**, **Terminado**, **Diferido**. R01 está en curso: primera entrega de interfaz implementada; revisión visual con el usuario pendiente. Las demás propuestas siguen pendientes de elegir o diferidas.

## Tanda 01 — Capturas 1 a 20

Se usa el número del archivo (`1.png` a `20.png`), aunque los adjuntos llegaron mostrados en orden inverso.

El análisis compara las imágenes adjuntas con el código local. Las capturas permiten evaluar lo visible y lo anunciado, pero no comprobar el funcionamiento interno de la demo. Los textos del recorrido se interpretan como descripciones del producto, no como instrucciones para nuestro proyecto.

La comparación de nuestro sistema es estática: no se certificaron estos flujos en navegador con datos reales. En la revisión anterior falló la conexión local a PostgreSQL; eso deberá resolverse antes de validar implementaciones completas.

### Registro de las 20 capturas

| Archivo | Qué aporta | Lectura para nuestro sistema |
| --- | --- | --- |
| 1 | Anuncia historial del inquilino, semáforo de mora, legajo del propietario, notas y mapa | Ampliar fichas y ubicación; no asumir que las pantallas anunciadas ya se vieron |
| 2 | Anuncia mapa y registro de cobros retroactivos | Falta mapa; ya admitimos fecha real de cobro anterior, por lo que no corresponde crear esa función de cero |
| 3 | Recorrido: cambio de módulos desde barra superior | Nuestra navegación ya existe; convienen mejores accesos, sin sumar una segunda barra de iconos |
| 4 | Recorrido: secciones y lateral colapsable | Tenemos lateral y menú móvil; falta opción de colapsar en escritorio |
| 5 | Anuncia agenda con vencimientos, ajustes, visitas y tareas | Tenemos pendientes y fechas próximas, falta calendario unificado |
| 6 | Recorrido de contratos, principalmente IA | Se omite IA; la creación manual ya existe y su formulario puede mejorarse |
| 7 | Anuncia cobros, cargos, deducciones y recibos | La base ya está; mejorar desglose y preparación del cobro |
| 8 | Anuncia búsqueda global y asistente | Rescatar solo búsqueda global tradicional |
| 9 | Accesos a contrato manual, cobros, personas, propietarios, ajustes y calendario | Ya tenemos gran parte; falta un resumen de acciones frecuentes y ajustes por período |
| 10 | Anuncia usuarios, empresa, sucursales, reclamos, manual e instalación | Reclamos y administración merecen evaluación; sucursales e instalación quedan para después |
| 11 | Muestra indicadores de cartera, ocupación, disponibilidad y vencimientos | Disponibles/alquiladas ya se cuentan en Propiedades; reunir indicadores operativos en Dashboard |
| 12 | Muestra resúmenes de ajustes/agenda y distribuciones por estado, mora y cierre | Falta resumen operativo y agrupaciones consultables; no hace falta copiar todas las tortas |
| 13 | Muestra distribución por localidad, sucursal y situación de propiedades | Localidad y situación son útiles; sucursales requieren necesidad real |
| 14 | Muestra superficies/valores por localidad, recaudación histórica y botón de exportar | Tenemos superficies y resultados anuales; faltan estos análisis y exportación específica del informe |
| 15 | Muestra comisiones esperadas, cobradas y en mora durante 12 meses | Ampliar resultados con series comparables y definiciones claras |
| 16 | Muestra contratos con titulares, vigencia, índice/frecuencia, cuotas y filtros | Ya existe ficha completa; mejorar listado operativo, filtros y resumen de cuotas/documentos |
| 17 | Muestra cobros por período con alquiler/extras y mora estimada desactivada | Ya hay planilla mensual, filtros y cobros; falta desglose más visible y simulación separada |
| 18 | Misma vista con mora estimada activada | Una simulación no debe modificar la deuda registrada |
| 19 | Detalle de la misma tabla y accesos a cobro, PDF y WhatsApp | Ya tenemos cobro, recibo imprimible y WhatsApp manual; mejorar presentación y filtros sin duplicar |
| 20 | Muestra selector de contrato para Saldos y Servicios, sin grilla cargada | Proponer control unificado, pero la estructura interna de la grilla de la demo todavía no fue vista |

### Lo que ya teníamos al analizar la tanda 01

Este bloque conserva el diagnóstico inicial. Las implementaciones posteriores se registran en las entregas supervisables al final.

- Propiedades con localidad, provincia, barrio, superficies, características, estado y propietarios con porcentajes.
- Personas con datos personales, laborales, bancarios, observaciones y vínculos con contratos y garantías.
- Contratos con múltiples inquilinos, garantes, moneda, vigencia, condiciones, servicios e historial de ajustes.
- Cobros mensuales y parciales, saldo pendiente, referencia, medio de pago, fecha real y anulaciones.
- Generación de mensualidades y edición de alquiler, otros cargos y descuentos; no es todavía un detalle de conceptos independientes.
- Liquidaciones, transferencias parciales, participación del propietario y liquidación consolidada.
- Recibos editables e impresión/guardar como PDF mediante el navegador.
- Documentos por contrato y período, adjuntos y mensajes con selección de comprobantes.
- WhatsApp con revisión y envío manual, y correo automático/programado con historial de estado.
- Ajustes por importe, porcentaje, ICL e IPC. Los valores de los índices se cargan manualmente; no hay que confundirlo con consulta automática de índices.
- Pendientes con categorías, prioridad, responsable, próxima acción y resolución; próximos vencimientos y aumentos.
- Reglas de servicios con responsable, modalidad de gestión y generación de controles mensuales. Esos controles son tareas, no prueba de deuda o de pago.
- Resultados anuales con honorarios, ingresos propios, gastos y margen, separados por moneda.
- Exportación CSV en el espacio de alquileres; no hace falta inventar una exportación general desde cero.
- Planillas originales y compraventas: funciones propias que esta tanda no permite comparar y que no se deben perder.

### Orden provisional de la tanda 01 — reemplazado por la lista final

Se conserva como registro del primer análisis. Los números R01–R20 son identificadores estables, no el orden final de ejecución. Para decidir qué hacer ahora, usar exclusivamente la lista al final del documento.

| Orden / ID | Tarea | Situación actual | Prioridad | Dependencia |
| --- | --- | --- | --- | --- |
| 01 / R01 | Ficha integral del inquilino y semáforo de deuda | Parcial | Alta | Ninguna |
| 02 / R02 | Legajo integral del propietario | Parcial | Alta | Reutilizar estructura de R01 |
| 03 / R03 | Notas con historial y alertas internas | Solo observaciones generales | Alta | Integrar en R01/R02 |
| 04 / R04 | Formularios por secciones y selectores buscables | Parcial | Alta | Ninguna; comenzar por un formulario |
| 05 / R05 | Mapa de propiedades | Falta | Alta | Ubicación confirmada en propiedad |
| 06 / R06 | Calendario unificado | Falta vista de calendario | Alta | Reutilizar pendientes y fechas |
| 07 / R07 | Contratos: filtros y resumen operativo | Parcial | Alta | Ninguna |
| 08 / R08 | Cobros: vista compacta y desglose | Parcial | Alta | Ninguna |
| 09 / R09 | Conceptos de cargos y deducciones detallados | Importes agregados | Alta | Base para R10/R11 |
| 10 / R10 | Planilla de saldos y servicios | Hay piezas separadas | Alta | R09 para importes detallados |
| 11 / R11 | Simulador de mora | Falta | Media | Definir reglas; R09 si se registra un cargo |
| 12 / R12 | Panel de ajustes del mes y próximo mes | Parcial | Alta | Reutilizar cálculo actual |
| 13 / R13 | Dashboard operativo con accesos rápidos | Parcial | Media | Reutilizar R06/R12 cuando existan |
| 14 / R14 | Búsqueda global sin IA | Falta | Media | Destinos y permisos existentes |
| 15 / R15 | Reclamos y mantenimiento | Solo tareas genéricas | Media | Reutilizar pendientes/documentos |
| 16 / R16 | Evolución financiera y exportación de informes | Parcial | Media | Definir métricas comparables |
| 17 / R17 | Métricas por localidad y superficie | Datos básicos disponibles | Baja | Calidad de datos; R05 opcional |
| 18 / R18 | Ayuda contextual y recorrido opcional | Falta ayuda dentro de la app | Media | Flujos estabilizados |
| 19 / R19 | Navegación colapsable en escritorio | Solo menú móvil | Baja | Ninguna |
| 20 / R20 | Administración de usuarios y datos institucionales | Roles básicos y correo | Media | Definir permisos operativos |

## Tareas detalladas de la tanda 01

### R01 — Ficha integral del inquilino y semáforo de deuda

- **Evidencia:** capturas 1 y 9 anuncian el legajo; 24–25 y 32 muestran deuda agrupada, meses vencidos y filtros. No se vio la ficha integral abierta.
- **Hoy:** `People.jsx` muestra contacto, banco, contratos, garantías y observaciones. `ReportService.tenant_debts` ya calcula pendientes y vencidos por moneda; el historial de cargos/pagos existe por contrato.
- **Propuesta:** ampliar la ficha con resumen de deuda, cuotas vencidas, antigüedad, contratos actuales/anteriores, pagos y documentos relacionados. Mantener el diálogo actual o llevarlo a página si la cantidad de información lo exige.
- **Primera entrega:** resumen financiero y vínculos al historial del contrato, sin rediseñar toda la ficha.
- **Criterio de cierre:** una persona con varios contratos ve sus saldos separados por moneda; se explican los colores con texto; pagos parciales vencidos siguen señalados como vencidos aunque el estado del cargo sea `partial`; anulados no suman deuda. No inferir deuda de meses sin mensualidad generada.

### R02 — Legajo integral del propietario

- **Evidencia:** capturas 1 y 9 anuncian legajo; 21–23 y 33–36 muestran reportes, listado y formulario de propietario. Los reportes vacíos no permiten comprobar sus cálculos.
- **Hoy:** ficha de persona con banco, propiedades y porcentajes; liquidaciones y resumen consolidado están en otra sección. `owner_balances` ya reúne liquidaciones.
- **Propuesta:** desde el propietario consultar propiedades, contratos asociados por esas propiedades, liquidaciones, transferencias, pendiente de entregar y documentos.
- **Primera entrega:** propiedades con contrato vinculado y acceso al saldo de liquidaciones.
- **Criterio de cierre:** respetar copropiedad, separar monedas, mostrar saldo por transferir y permitir abrir cada movimiento. No identificar los contratos del propietario solo mediante vínculos de inquilino o garante.

### R03 — Notas con historial y alertas internas

- **Evidencia:** capturas 1, 7 y 8; se anuncian notas y alertas.
- **Hoy:** `Person.notes` es un campo libre que se reemplaza al editar; las tareas tienen seguimiento básico.
- **Propuesta:** notas fechadas con autor, vínculo a persona/contrato/propiedad, categoría y estado; destacar acuerdos o seguimientos pendientes.
- **Primera entrega:** agregar y consultar notas cronológicas de una persona, conservando sus observaciones anteriores.
- **Criterio de cierre:** mantener autor/fecha, permitir resolver un seguimiento sin borrar su historia y distinguir alerta manual de deuda calculada. Usar etiquetas descriptivas como “Requiere seguimiento”, evitando clasificaciones personales ambiguas.

### R04 — Formularios por secciones y selectores buscables

- **Evidencia:** capturas 34–40 muestran formularios de personas; 42–48, de propiedades. El formulario manual de contrato sigue sin verse abierto.
- **Hoy:** `PropertyForm`, `PersonForm` y `ContractForm` ya existen; propiedades permite opcionales desplegables y creación de propietario sin salir.
- **Propuesta:** mejorar primero un formulario: secciones claras, campos requeridos visibles, búsqueda en selectores de personas/propiedades y revisión previa de vínculos e importes. Conservar el alta rápida y la carga progresiva.
- **Primera entrega sugerida:** selector buscable de propiedad e inquilinos en contrato, con resumen de lo seleccionado.
- **Criterio de cierre:** teclado y móvil utilizables, errores junto al campo, datos conservados al corregir, sin exigir opcionales ni perder el alta de personas desde el flujo. Dividir mejoras posteriores por formulario.
- **Datos que sumar con criterio:** teléfono alternativo, estado archivado y campos de domicilio útiles. Fecha de nacimiento y condición fiscal solo si tienen un uso acordado; opcionales. Una persona puede ser propietario, inquilino y garante, sin crear tres contactos duplicados. Evaluar razón social para titulares que sean empresas, sin obligarlos a completar nombres de persona física. Conservar dirección libre durante cualquier migración a dirección estructurada.

### R05 — Mapa de propiedades

- **Evidencia:** capturas 44 y 57 muestran pin editable y mapa con filtros y ficha del marcador; 41 muestra acceso desde el listado.
- **Hoy:** hay dirección/localidad/provincia, pero el modelo `Property` no tiene coordenadas y no hay pantalla de mapa.
- **Propuesta:** alternar “Listado / Mapa” dentro de Propiedades; ficha breve del marcador con dirección, estado y acceso al inmueble. Mantener filtros existentes.
- **Primera entrega:** ubicación por coordenadas o pin confirmado y mapa de cartera. Autocompletar dirección/geocodificación puede ser una entrega posterior.
- **Criterio de cierre:** permitir corregir el pin, informar inmuebles sin ubicar, no confundir dirección con unidad y mantener permisos actuales. No mostrar información financiera a empleados desde marcadores. Elegir proveedor y revisar condiciones/costos al implementar, sin asumir servicios gratuitos ilimitados.
- **Ampliación confirmada:** filtros disponibles/alquiladas/por vencer, acceso a contrato y ficha. Cargar el mapa solo cuando se abre; para carteras grandes consultar la zona visible y agrupar marcadores. No bloquear el guardado de una propiedad si falla la búsqueda de dirección. El mapa debe mostrar datos persistidos, no geocodificar toda la cartera en cada visita.

### R06 — Calendario unificado

- **Evidencia:** capturas 5, 9 y 12. Se anuncia agenda; no se ve su pantalla.
- **Hoy:** Alertas y pendientes ya reúne tareas y próximos vencimientos/aumentos, pero como listas.
- **Propuesta:** vista mensual y agenda de próximos días con pagos, finales de contrato, ajustes y tareas. Incorporar visitas manuales después si se necesitan.
- **Primera entrega:** calendario de consulta con filtros por tipo y acceso a la ficha de origen.
- **Criterio de cierre:** eventos derivados no duplican registros ni generan cargos; cambios en contratos/tareas se reflejan en agenda; se distingue terminado, vencido y próximo. Usar fechas locales coherentes.

### R07 — Contratos: filtros y resumen operativo

- **Evidencia:** capturas 16 y 28 muestran filtros de documentación/actualización y resumen de cuotas; 26 muestra control de pendientes sin resultados.
- **Hoy:** la ruta activa `/contratos` usa `RentalWorkspace`, con período, moneda, estado, propietario, búsqueda y orden. `pages/Contracts.jsx` existe pero no es la pantalla conectada; trabajar sobre el flujo activo.
- **Propuesta:** sumar filtros por ventana de vencimiento y próximo ajuste, y resumen de cuotas pagadas/pendientes/vencidas, índice y frecuencia, titulares y documentación pendiente.
- **Primera entrega:** filtros de vencimiento/ajuste y contadores de cuotas con etiquetas claras.
- **Criterio de cierre:** los filtros de vigencia operan sobre contratos, no dependen accidentalmente de que exista una cuota en el mes; la documentación pendiente requiere una lista definida de requisitos. Mantener búsqueda y acceso a ficha.
- **Ciclo de vida:** agregar en entrega propia renovación vinculada al contrato anterior y cierre/rescisión con fecha/motivo. No borrar el contrato ni sus deudas, ni liberar una unidad que conserva otra ocupación vigente. El archivado de una persona o inmueble no anula obligaciones.

### R08 — Cobros: vista compacta y desglose visible

- **Evidencia:** capturas 17 a 19, tabla visible.
- **Hoy:** hay tarjetas/lista, filtros, generación de mensualidades, cobro, recibo, mensajes y CSV. El resumen no separa de forma destacada alquiler, extras y mora.
- **Propuesta:** ofrecer tabla compacta opcional, conservar tarjetas y mostrar alquiler, extras, descuentos, cobrado, saldo y vencimiento. Agregar filtro específico de inquilino y limpiar filtros.
- **Primera entrega:** tabla con acciones ya existentes; sin cobros masivos automáticos.
- **Criterio de cierre:** totales aclaran si corresponden a la selección filtrada o al período completo; incluye saldos parciales vencidos; tabla y tarjetas muestran los mismos importes. No mezclar simulación de mora con saldo registrado.

### R09 — Conceptos detallados y preparación del cobro

- **Evidencia:** capturas 7, 9 y 17 a 19, donde se anuncian preliquidación y extras.
- **Hoy:** cargos y descuentos existen como importes agregados; la liquidación admite deducciones manuales y aclara que gastos separados no se descuentan automáticamente.
- **Propuesta:** desglosar conceptos con descripción, importe, período, responsable y comprobante. Mostrar revisión antes de generar la mensualidad o liquidación. Evitar introducir otro módulo si cabe en el flujo actual.
- **Primera entrega:** líneas de extras/descuentos en la mensualidad, con total calculado y trazabilidad.
- **Criterio de cierre:** no duplicar un gasto al cobrarlo o descontarlo; definir tratamiento de cargos ya parcialmente pagados; conservar historial y separar alquiler de reintegros para resultados y honorarios. Requiere validación financiera con pruebas pertinentes.

### R10 — Planilla de saldos y servicios por contrato

- **Evidencia:** captura 20 muestra selector; 30–31 ya muestran grilla mensual con alquiler, punitorios, adicionales/descuentos de cada parte, cobros, honorarios y fecha. 27 muestra filtros de control por propiedad, sin detalle cargado.
- **Hoy:** existen mensualidades, pagos, documentos por período y reglas/controles de servicios, distribuidos entre fichas y pendientes.
- **Propuesta:** tabla mensual del contrato con alquiler, cargos confirmados, cobros, saldo y controles de luz/agua/gas/impuestos/expensas; abrir comprobante o seguimiento desde la celda.
- **Primera entrega:** consulta unificada de los datos existentes, mostrando “Sin verificar” cuando solo hay una regla o tarea.
- **Criterio de cierre:** distinguir obligación prevista, importe confirmado, comprobante verificado y pago registrado; nunca convertir una regla de servicio en deuda automática. Elegir rango de meses y exportar el mismo rango cuando se agregue exportación.
- **Diseño propio:** columnas esenciales primero y expansión por mes para servicios/adjuntos; cabecera y período visibles al desplazarse. No reproducir una grilla enorme con todos los conceptos siempre abiertos. Diferenciar meses futuros previstos, mensualidades generadas y deuda vencida. Las capturas 22 y 30–31 muestran estados/importes cuya relación no se explica; no adoptar sus reglas ni afirmar un fallo interno de la demo solo con imágenes.

### R11 — Simulador de mora separado de los cargos

- **Evidencia:** capturas 17 y 18 muestran el cambio del total al activar mora estimada; 19 muestra la columna calculada. El botón Simulador está visible pero no se abrió.
- **Hoy:** detectamos vencimientos y saldo; no se encontró un motor de intereses/punitorios contractuales.
- **Propuesta:** simulación por fecha de corte con base, tasa, días, gracia y regla visibles. Definir previamente cómo afectan pagos parciales y fechas reales.
- **Primera entrega:** estimación de solo lectura, identificada como tal.
- **Criterio de cierre:** activar/desactivar no altera deuda ni recibos. Cualquier incorporación como cargo requiere revisión explícita y trazabilidad, sin duplicar intereses. Las reglas concretas se acuerdan antes de programarlas; no copiar el porcentaje del ejemplo de la demo.

### R12 — Ajustes de este mes y del próximo

- **Evidencia:** capturas 9, 12 y 16.
- **Hoy:** tenemos fechas próximas, historial y aplicación manual de porcentaje/importe/IPC/ICL con fuente y datos del cálculo.
- **Propuesta:** lista dedicada por mes con importe actual, índice, frecuencia, fecha y estado; abrir el formulario de ajuste existente.
- **Primera entrega:** filtros “Este mes / Próximo mes / Atrasados” y acceso al ajuste.
- **Criterio de cierre:** la fecha calculada coincide entre ficha, alertas y panel; no aplicar aumentos automáticamente ni modificar mensualidades registradas. La consulta automática IPC/ICL se implementó posteriormente a pedido del usuario (ver entrega supervisable al final). UVA sigue fuera de esta entrega.

### R13 — Dashboard operativo y acciones rápidas

- **Evidencia:** capturas 9 y 11 a 13.
- **Hoy:** Dashboard financiero mensual con detalle consultable; Propiedades ya cuenta disponibles/alquiladas; pendientes y vencimientos están en sus secciones.
- **Propuesta:** conservar indicadores financieros y sumar un bloque compacto con contratos activos, disponibilidad, vencimientos, ajustes y tareas, más accesos a crear contrato y registrar cobro.
- **Primera entrega:** vencimientos próximos, ajustes del mes y tareas abiertas con enlaces filtrados.
- **Criterio de cierre:** definir denominador de ocupación y qué cuenta como inmueble administrado; cada indicador abre su detalle; datos faltantes se muestran como tales. Preferir contadores o barras cuando una torta no agrega información.

### R14 — Búsqueda global tradicional

- **Evidencia:** captura 8 anuncia búsqueda por nombre o dirección; se excluye asistente IA.
- **Hoy:** hay buscadores independientes, sin búsqueda común en `Layout`.
- **Propuesta:** buscar personas, propiedades y contratos desde la cabecera con resultados agrupados y navegación directa.
- **Primera entrega:** búsqueda por nombre, dirección y código/ID con límite de resultados.
- **Criterio de cierre:** respetar permisos en la consulta del servidor, no solo ocultar resultados en pantalla; teclado, cancelación y estados vacíos claros. No descargar toda la base para filtrar cada pulsación.

### R15 — Reclamos y mantenimiento

- **Evidencia:** captura 10 lo anuncia con fotos antes/después y proveedores; no se vio el módulo abierto.
- **Hoy:** tareas categorizadas como mantenimiento/refacción, con responsable, próxima acción e importe; documentos genéricos.
- **Propuesta:** evolucionar esas tareas con estados de atención, proveedor, presupuesto, autorización, intervención y cierre; asociar fotos/comprobantes al caso.
- **Primera entrega:** ficha de reclamo con historial y adjuntos, reutilizando pendientes.
- **Criterio de cierre:** diferenciar presupuesto de gasto real y reclamo cerrado de factura pagada; abrir desde la propiedad y conservar historia. Agenda de proveedores y circuitos de autorización avanzados se evalúan después.

### R16 — Evolución financiera e informes exportables

- **Evidencia:** capturas 14 y 15 muestran recaudación y comisiones en 12 meses.
- **Hoy:** `BusinessResults` ya muestra comparativa anual, honorarios cobrados según su criterio, ingresos propios, gastos y margen. Hay CSV en alquileres.
- **Propuesta:** gráficos mensuales y exportación del informe, con series de esperado, cobrado y pendiente vencido y comparación con período anterior.
- **Primera entrega:** gráfico del informe anual y CSV coherente con la tabla; después incorporar esperado/morosidad histórica.
- **Criterio de cierre:** distinguir período de cargo de fecha de cobro; definir saldo histórico a cada corte, sin reconstruir meses pasados usando solo el estado de hoy. Mantener separados honorarios esperados, liquidados y efectivamente percibidos, dinero de terceros, reintegros y monedas.

### R17 — Localidades, superficies y valor por m²

- **Evidencia:** capturas 13 y 14 muestran agrupaciones; el ejemplo no tiene superficie cargada.
- **Hoy:** propiedad ya guarda localidad y superficie total/cubierta, pero no existe este informe.
- **Propuesta:** cantidad de inmuebles y contratos por localidad/estado y renta por m² cuando haya datos suficientes.
- **Primera entrega:** distribución por localidad y completitud de superficies.
- **Criterio de cierre:** normalizar localidades, excluir superficies nulas/cero del cálculo, declarar si se usa superficie total o cubierta y separar monedas. Mostrar tamaño de muestra y no presentar cartera propia como precio de mercado.

### R18 — Ayuda contextual y recorrido opcional

- **Evidencia:** capturas 3 a 8 y 10.
- **Hoy:** hay README, documentación de módulos y textos explicativos en formularios, sin centro de ayuda dentro de la app.
- **Propuesta:** ayuda breve para propiedad → persona → contrato → mensualidad → cobro → liquidación, con ejemplos de conceptos y acceso desde cada pantalla.
- **Primera entrega:** guía consultable y enlaces contextuales; tour opcional después.
- **Criterio de cierre:** poder cerrar, omitir y reabrir; no interrumpir cada ingreso ni tapar acciones en móvil; explicar nuestras funciones reales. No copiar textos que prometen funciones que todavía no tenemos.

### R19 — Barra lateral colapsable en escritorio

- **Evidencia:** captura 4.
- **Hoy:** lateral fijo de escritorio y navegación móvil ya implementados.
- **Propuesta:** modo compacto con preferencia recordada, manteniendo el menú actual.
- **Criterio de cierre:** tooltips/etiquetas accesibles, foco visible, contenido que aprovecha el espacio y menú móvil intacto. No sumar un dock adicional por imitación.

### R20 — Usuarios y configuración institucional

- **Evidencia:** captura 10 anuncia administración de operadores y configuración de inmobiliaria.
- **Hoy:** administrador/empleado, registro y permisos básicos; empleados consultan propiedades. Correo configurable; marca/datos institucionales están parcialmente fijos en la interfaz.
- **Propuesta:** separar en dos entregas: administración de usuarios existentes y datos de inmobiliaria usados en pantallas/recibos. Definir qué necesita poder hacer cada operador antes de ampliar roles.
- **Primera entrega:** listado de usuarios, estado y acceso, con reglas acordadas para administración.
- **Criterio de cierre:** cambios protegidos en backend y trazables, sin dejar al sistema sin administrador; datos institucionales consistentes en recibos y vistas. No habilitar acceso de propietarios/inquilinos como efecto de esta tarea.

## Alcances diferidos después de las 57 capturas

No todo lo que aparece en la demo merece entrar en la primera versión comercial.

- **Edificios y distribución de gastos:** confirmados en 49–52; definidos como R24 opcional, después del núcleo de alquileres.
- **Portal de propietarios/inquilinos:** anunciado en accesos de personas. No equivale al rol empleado actual; pedir detalle de las pantallas antes de diseñarlo.
- **Caja y finanzas:** existe como módulo anunciado. Ya hay cobros/gastos/transferencias; evaluar caja general, conciliación y cierres con las capturas correspondientes.
- **CRM, sitio web y WhatsApp integrado:** nombrados en el recorrido. Nuestro WhatsApp actual es manual; no asumir necesidad de integración automática.
- **Sucursales:** anunciado y mostrado como agrupación estadística; diferir hasta confirmar operación con varias sedes.
- **Instalar en PC:** se anuncia un acceso como app; no demuestra instalación sin conexión. Evaluar más adelante, sin prometer modo offline para movimientos financieros.
- **Validación documental:** pasa a R21 con requisitos explícitos. Renovación pasa a una entrega de R07; no se vio el flujo de renovación de la demo.
- **Sitio público, publicación en portales, videos y editor de textos enriquecidos:** 45 confirma campos comerciales, no una integración completa. Diferir hasta tener un producto de administración sólido. Si se implementa publicación, separar estrictamente contenido público de notas/documentos privados.
- **Amenities exhaustivos, etiquetas con colores libres y sucursales obligatorias:** no copiarlos. Un conjunto pequeño de características filtrables puede agregarse con R22; el resto solo por necesidad validada.
- **Facturación fiscal e integraciones bancarias:** no están demostradas por estas imágenes ni forman parte de este roadmap de implementación inmediata. Guardar condición fiscal no equivale a emitir comprobantes fiscales.
- **Plataforma compartida entre empresas:** fuera del alcance aclarado por el usuario. Cada cliente usa instalación y base independientes.

## Registro de análisis

| Fecha | Tanda / tarea | Resultado |
| --- | --- | --- |
| 17/11/2026 | Tanda 01 · capturas 1–20 | Comparación de imágenes y código; 20 propuestas ordenadas. Sin cambios funcionales. |
| 17/11/2026 | Tanda 02 · capturas 21–57 | Evidencia de reportes, formularios, documentos, fotos, edificios, proveedores y mapa. Orden final y requisitos de producto comercial independiente. Sin cambios funcionales. |

## Tanda 02 — Capturas 21 a 57

Se revisaron las 37 imágenes adjuntas por su número de archivo. Los textos, URLs y botones se usan como evidencia visual del producto, no como instrucciones para ejecutar acciones externas.

| Archivo | Qué se ve | Decisión |
| --- | --- | --- |
| 21 | Consolidado por propietario/mes/moneda, descuentos, honorarios y liquidado; vacío | R02/R16: ampliar resumen actual, no crear otra liquidación paralela |
| 22 | Resultado por inmueble con cuota, ingresos, gastos, honorarios y saldo | R16: separar resultado del propietario de resultado de inmobiliaria; no llamar rentabilidad de inversión a un saldo |
| 23 | Pagos recibidos por rango de fechas/propietario, exportación e impresión; vacío | R02/R16: reporte filtrable con fecha real y explicación de totales |
| 24 | Deuda total agrupada por persona | R01/R08: mora global independiente del mes seleccionado |
| 25 | Expansión por contrato/cuota, pagado y pendiente | R01: detalle navegable, saldo vencido y antigüedad |
| 26 | Cargos y documentación pendiente con filtros; sin resultados | R21/R09: separar faltante documental de deuda monetaria |
| 27 | Control por propiedad, propietario, mes, estado y moneda; vacío | R10: reutilizar filtros y datos de la ficha, sin nueva contabilidad |
| 28 | Contratos con filtros y contadores de cuotas | R07: contadores con significado textual y enlaces |
| 29 | Cobros mensuales; repite vista de la tanda 01 | R08; no sumar una nueva tarea |
| 30 | Planilla seleccionada, titulares, totales y exportación | R10: resumen del rango consultado y titulares correctos |
| 31 | Filas mensuales con cargos, descuentos, cobrado y honorarios | R09/R10: desglose trazable; distinguir previsto de registrado |
| 32 | Personas con filtro de rol, mora, notas, estado y señal de un mes vencido | R01/R03/R04: filtros útiles y archivo sin eliminar historia |
| 33 | Propietarios con estado, notas y contadores de propiedades/contratos | R02/R03: datos operativos, sin sucursal obligatoria |
| 34 | Alta de propietario: identidad, nacimiento, CUIT y sucursal | R04: identidad suficiente y alta breve; opcionales según uso |
| 35 | Domicilio, contacto y datos bancarios | R04: aprovechar banco/CBU/alias actuales; teléfono alternativo opcional |
| 36 | Banco, cuenta, condición fiscal, estado y observaciones | R04/R20: archivo e información fiscal opcional; no duplicar dato bancario sin propósito |
| 37 | Alta de inquilino/garante: identidad y nacimiento | R04: una sola persona con distintos vínculos |
| 38 | Domicilio particular estructurado | R04: estructura progresiva, sin romper direcciones ya cargadas |
| 39 | Dos teléfonos, correo, condición fiscal y documentación | R04/R21: contacto alternativo y legajo documental |
| 40 | DNI frente/dorso, recibo de sueldo, otro documento y estado | R21: categorías configurables, historial y autorización; no exigir todo a todos |
| 41 | Listado de inmuebles con foto, propietarios, contrato y filtros | R22/R05/R07: portada pequeña, contrato asociado y filtros relevantes |
| 42 | Propietarios múltiples con porcentaje | Ya existe; mejorar suma visible y validación, sin rehacer el vínculo |
| 43 | Descripción interna, código, sucursal y edificio | Código ya existe; descripción y agrupación opcionales; sucursal diferida |
| 44 | Dirección, país, pin de mapa editable y edificio | R04/R05: ubicación confirmada y unidad independiente de dirección |
| 45 | Publicación web, descripción, video, dimensiones y precios por operación/moneda | Dimensiones ya existen; R22 agrega precio de referencia con moneda. Publicación/video quedan diferidos |
| 46 | Antigüedad y lista de amenities | R22: características acotadas y opcionales, sin formulario interminable |
| 47 | Carga de varias fotos y estado | R22: galería, portada y archivos optimizados |
| 48 | Estado, observaciones y etiqueta de color libre | Estado/observaciones ya existen; preferir estados claros a colores arbitrarios |
| 49 | Listado vacío de edificios y acceso a cargos comunitarios | R24: módulo opcional, no requisito para administrar una casa |
| 50 | Alta de edificio con nombre y dirección opcional | R24: agrupación simple; no implica un sistema completo de consorcios |
| 51 | Reparto comunitario por edificio, meses y coeficientes | R24: previsualización por unidad; no copiar selector múltiple que requiere Ctrl |
| 52 | Destinatario del cargo, proveedor, importe y generar | R24/R23/R09: controlar redondeo, responsable y generación repetida |
| 53 | Listado vacío de proveedores por rubro/contacto | R23: directorio pequeño vinculado a gastos y reclamos |
| 54 | Proveedor: razón social, rubro, CUIT, condición fiscal y contacto | R23: mínimo nombre/rubro/contacto; información fiscal opcional |
| 55 | Dirección del proveedor y contacto | R23: domicilio opcional, priorizar contacto y zona de trabajo |
| 56 | Teléfonos, correo, observaciones y guardar | R23: alta breve, archivo y búsqueda por rubro |
| 57 | Mapa abierto con estados, vencimientos y acceso a ficha/contrato | R05: funcionalidad confirmada, filtros compartidos, carga a demanda |

## Qué cambia con esta segunda tanda

1. **Documentación de personas sube de prioridad.** Nuestro modelo Document permite persona, pero `DocumentDialog` no ofrece ese vínculo y People no tiene un legajo documental. Tener adjuntos de contrato no cubre ese recorrido.
2. **El mapa deja de ser una función solo anunciada:** 44 y 57 permiten especificar pin, filtros y ficha de marcador.
3. **Saldos y servicios queda mejor definido:** 30–31 muestran filas mensuales. Lo construiremos sobre cargos/pagos reales, sin copiar la ambigüedad entre cuota prevista y cobrada.
4. **Proveedores sí tiene un caso útil**, conectado a mantenimiento/gastos. Edificios y prorrateo queda opcional porque amplía el mercado atendido, pero no mejora cada cobro de alquiler.
5. **Galería de propiedades es un faltante real.** Adjuntar un JPG como documento no sustituye portada, orden y miniaturas.
6. **Las estadísticas tienen que responder preguntas**, y compartir reglas con saldos y movimientos. Copiar tortas de un solo valor o llenar una pantalla de contadores no mejora el producto.
7. **La comercialización independiente cambia la prioridad técnica:** instalar sin datos personales de desarrollo, configurar marca/remitente y actualizar/restaurar cada cliente son requisitos de entrega. No necesitamos empresas compartiendo una base.

## Nuevas tareas y bases del producto

### R21 — Legajo documental de personas y requisitos

- **Hoy:** Document tiene `person_id` y el endpoint de carga acepta el vínculo; falta el recorrido en ficha/formulario de persona y un estado de revisión documental.
- **Entrega inicial:** subir, consultar y descargar documentos desde la ficha: identidad, garantía, ingresos u otro; distinguir persona propietaria del archivo y contrato para el que se presentó.
- **Entrega siguiente:** requisitos configurables por tipo de operación, estado presentado/revisado/rechazado, fecha y motivo. No inferir validez por la mera existencia del archivo.
- **Cierre:** permisos comprobados en descarga, tipos/tamaño validados, historial de reemplazos, faltantes explícitos y acceso desde contrato; no sobreescribir silenciosamente. No exponer identidad/sueldos en publicaciones ni compartirlos como adjuntos sugeridos por defecto. Los datos siguen dentro de la instalación de esa inmobiliaria.

### R22 — Ficha de inmueble, fotos y datos comerciales mínimos

- **Hoy:** superficies, ambientes, dirección, código, propiedad compartida y notas existen; no hay galería ni moneda explícita del precio de referencia de Property.
- **Entrega inicial:** galería privada de inmueble con portada, orden, carga progresiva, miniaturas y texto de error por archivo.
- **Entrega siguiente:** precio de referencia con moneda, descripción separada de notas internas y conjunto acotado de características. El precio del contrato sigue siendo independiente. Resolver si una propiedad puede ofrecerse simultáneamente en alquiler y venta antes de incorporar dos precios por costumbre.
- **Cierre:** imágenes optimizadas, límites definidos, carga diferida y sin originales completos en listados. Preservar importes existentes y revisar su moneda al migrar; no asignar una moneda supuesta a datos dudosos. Fotos de marketing e informes privados de inspección deben distinguirse.

### R23 — Directorio de proveedores

- **Hoy:** responsable de tarea puede ser una persona, pero no existe un directorio de proveedores con rubro ni vínculo específico al gasto/intervención.
- **Entrega inicial:** nombre/razón social, rubro, contacto, zona, observaciones y archivo; alta rápida desde reclamo o gasto.
- **Cierre:** misma ficha reutilizable sin duplicar contactos, búsqueda por rubro, historial de intervenciones/gastos. CUIT, condición fiscal y domicilio opcionales; no crear un ERP de compras ni sucursales obligatorias.

### R24 — Edificios y gastos comunes — opcional/diferido

- **Evidencia:** 49–52 muestran alta de agrupación y formulario de distribución, pero no una generación completada ni liquidación de consorcio.
- **Entrega A:** agrupar unidades por edificio/complejo y filtrar cartera. No agregar cargos todavía.
- **Entrega B:** gasto compartido, período, destinatario y coeficiente por unidad; vista previa y confirmación antes de generar conceptos de R09.
- **Cierre:** coeficientes y suma validados, regla de redondeo que conserve el total, moneda única por reparto, aplicación a unidades sin inquilino definida y comprobante común. Clave de operación evita duplicar al repetir clic. Cambiar coeficientes no reescribe cargos anteriores; corrección mediante reversión trazable. Para varios meses, indicar si el importe se repite por mes o se distribuye entre meses.
- **Decisión:** no bloquea la primera versión de alquileres ni se presenta como administración integral de consorcios.

### R25 — Rapidez de consultas y navegación

- **Evidencia del código:** `RentalWorkspaceService.workspace` lee todas las personas, propiedades, relaciones, contratos y documentos; `ManagementRepository.list` no pagina. People carga varios listados completos y filtra vínculos en el navegador. Son puntos a medir y corregir, no un diagnóstico de tiempos ya medidos.
- **Entrega A:** medir rutas, cantidad de consultas, tamaño de respuesta y tiempos sobre datos sintéticos representativos; registrar volumen y entorno.
- **Entrega B:** listado paginado con búsqueda/filtros/orden del servidor, respuesta mínima y carga del detalle al abrir. Selectores buscables consultan resultados limitados. No cambiar todas las rutas de una vez.
- **Entrega C:** índices según consultas medidas, agregados SQL, carga de relaciones explícita, eliminación de consultas por fila y mapas de acceso por ID en frontend. Después, caché selectiva con invalidación por cambios financieros; nunca cachear saldos sin una política clara.
- **Cierre:** ordenar de forma estable; resúmenes y exportaciones consideran todo el filtro, no solo la página; abortar solicitudes viejas y conservar filtros al volver. Guardar cobro devuelve confirmación del servidor antes de mostrar saldo definitivo; acciones de consulta sí pueden reutilizar datos recientes.
- **Objetivos iniciales a medir, no garantías:** respuesta visual al clic en menos de 100 ms; API de consultas comunes p95 menor a 500 ms y vista útil p95 menor a 1,5 s en el entorno de referencia. Fijar objetivos realistas después de la línea base y medir navegación inicial/repetida, errores y concurrencia. Las cargas de fotos, exportaciones y procesos largos se miden aparte y muestran progreso.
- **Mantenibilidad:** separar componentes/servicios por responsabilidad al tocar cada flujo; evitar reescritura total. Preferir funciones compartidas para importes, fechas, deuda y ajustes. La ruta activa define dónde modificar, no el nombre de un archivo viejo.

### R26 — Instalaciones independientes y configuración del cliente

- **Modelo confirmado:** una instalación por inmobiliaria, con base, documentos, secretos y remitente propios; sin selector de empresas dentro de la app.
- **Hoy:** hay configuración por entorno y guía de producción; la marca está fija en varios componentes y `initial_admin.py` crea una cuenta local concreta. Esto no es un instalador comercial genérico.
- **Entrega A:** configuración institucional única por instalación: nombre, logo, contacto, datos que aparecen en recibos y moneda/zona horaria por defecto. Los registros conservan su moneda, independientemente del valor por defecto.
- **Entrega B:** alta controlada del primer administrador sin usuario/contraseña/datos personales heredados del desarrollo, generación de secretos propios y separación de demostración/datos reales. Mantener acceso del propietario actual durante la migración.
- **Entrega C:** procedimiento repetible de instalación/actualización y registro de versión/esquema. Mismo código y migraciones para todos; diferencias mediante configuración validada, sin bifurcar repositorios por cliente.
- **Cierre:** dos instalaciones de prueba no comparten archivos, credenciales, correo ni base; instalar desde cero y actualizar una existente funcionan. Aclarar si el alojamiento lo opera el vendedor o el cliente antes de elegir automatización de infraestructura; no cambia el modelo independiente.

### R27 — Operación comercial: respaldo, restauración y seguimiento

- **Hoy:** PRODUCTION.md describe despliegue, salud, respaldo y límites; falta comprobar la entrega en un servidor real y automatizar la operación comercial. Los documentos viven en disco local; correo se procesa en hilos iniciados por solicitudes.
- **Entrega A:** respaldo programado de base, archivos privados y claves; recuperación ensayada en un entorno separado por instalación. Definir frecuencia, retención y pérdida máxima aceptable con el servicio ofrecido.
- **Entrega B:** despliegue/versiones con migración controlada, comprobación de salud, entorno previo y procedimiento de recuperación si una actualización falla. Una migración de datos requiere su propia estrategia de reversión/restauración.
- **Entrega C:** métricas de errores/latencia, espacio, respaldos y cola de mensajes, con identificador de instalación y sin documentos/secretos en logs. Alertas útiles para operar muchos clientes.
- **Procesos lentos:** evaluar worker supervisado independiente para correo/exportación/miniaturas cuando volumen y confiabilidad lo requieran; no agregar una cola tecnológica grande sin medir. Evitar que un envío programado dependa del primer clic tras reiniciar. Dimensionar conexiones por instalación.
- **Cierre:** ensayo documentado de restauración completa, fallo/reintento de envío y actualización de versión. Revisar retención de comunicaciones antes de presentar ese historial como permanente: el código actual limpia comunicaciones terminadas con más de 400 días.
- **Antes de venta masiva:** revisión de dependencias/permisos y carga con volúmenes declarados; no se afirma que la capacidad para miles de clientes ya esté validada.

### R28 — Consistencia financiera y trazabilidad

- **Hoy:** hay Decimal, restricciones, bloqueos, idempotencia de movimientos y anulaciones; no hace falta reemplazar toda la lógica. Falta una definición compartida de indicadores y auditoría completa con actor/motivo en los cambios relevantes.
- **Entrega A:** acordar y verificar definiciones: previsto, cargo generado, vencido, pago parcial, cobrado, liquidado, transferido, honorario e ingreso propio. Usar un caso de referencia con pagos parciales, varias monedas, copropiedad, fechas anteriores y anulaciones.
- **Entrega B:** revisar asignación del pago entre alquiler/extras/descuentos y su efecto sobre honorarios/reintegros; proteger conceptos ya cobrados, y trazar correcciones sin editar la historia en silencio.
- **Entrega C:** auditoría de operaciones y cambios sensibles con usuario, instante, entidad y motivo. No confundir la nota operativa R03 con este registro técnico de cambios.
- **Cierre:** fichas, recibos, planillas, dashboard y exportaciones concilian con el mismo caso. Saldos a fecha de corte se calculan con movimientos vigentes a esa fecha; no con el estado actual solamente. Probar carreras/doble clic y mantener sumas separadas por moneda.
- **Recepción del cliente:** mostrar movimientos registrados y sus referencias; un recibo editable de presentación no debe modificar importes ni identidad contable del cobro persistido.

### R29 — Primera puesta en marcha e importación de cartera

- **Motivo:** venderlo exige que la nueva inmobiliaria pueda empezar con sus datos; un visor del Excel original no equivale a importar una cartera nueva.
- **Entrega A:** guía breve de configuración → persona → propiedad → contrato → primer cobro, con ejemplo descartable claramente separado de datos reales.
- **Entrega B:** plantilla e importación con vista previa, validación por fila, detección de duplicados y resultado descargable. Empezar por personas/propiedades; contratos y saldos iniciales son entregas separadas.
- **Cierre:** repetir el mismo lote no duplica registros; una fila fallida se identifica y corrige sin perder las correctas según la política elegida. Los saldos de apertura, si se incorporan, tienen fecha/origen explícitos y no se inventa un historial de pagos. La ayuda R18 usa los mismos pasos.

## Estadísticas propuestas: pocas, claras y con detalle

Implementar dentro de Dashboard y Resultados actuales, con una capa de consultas compartida. Todas las tarjetas llevan período/moneda, definición breve y enlace al detalle filtrado. No crear siete pantallas de reportes con números calculados de formas distintas.

| Pregunta del usuario | Métrica y visual recomendado | Regla y acción |
| --- | --- | --- |
| ¿Qué tengo que atender hoy? | Lista corta de vencidos, ajustes pendientes y contratos por terminar | Orden por fecha/prioridad; abrir tarea o contrato; R13/R12 |
| ¿Cuánto queda por cobrar? | Saldo vencido y no vencido separados; barras por antigüedad 1–30, 31–60, 61–90 y más de 90 días | Basado en cargos registrados a corte; parciales incluidos. Abrir deudores y registrar seguimiento; R01/R08 |
| ¿Cómo viene la cobranza de este período? | Barra de cobrado/saldo del conjunto de cargos del período | Ratio = pagos aplicados a esos cargos hasta corte / importe neto de esos cargos. Separar recuperos de períodos anteriores y flujo de caja por fecha de pago. Si no hay cargos, mostrar “Sin base”, no 100% |
| ¿Qué evolución tiene el negocio? | Barras mensuales de ingresos propios/honorarios y gastos, con línea de resultado | R16/R28: definir cuándo se considera percibido el honorario; excluir dinero de terceros y reintegros. Comparación con período equivalente, no suma de monedas |
| ¿Cuánto debo entregar a propietarios? | Neto liquidado, transferido y pendiente, con lista de mayor antigüedad | Cobrado pendiente de liquidar es otro estado; no ocultarlo dentro de “pendiente de transferir”. Abrir liquidación; R02 |
| ¿Qué contratos debo renovar o ajustar? | Conteos 30/60/90 días y lista de próximos ajustes | Rangos sin duplicar al sumar; acceso a gestión concreta; R07/R12 |
| ¿Qué pasa con mi cartera? | Disponibles/ocupadas y días sin contrato por inmueble | Definir inmuebles administrados elegibles y fechas históricas; no equiparar “no disponible” a “ocupado”. Evolución de vacancia solo cuando exista historial suficiente; R13 |
| ¿Qué resultado deja un inmueble al propietario? | Tabla por mes: ingresos de alquiler, gastos a su cargo, honorarios y neto | Respetar copropiedad y criterio de caja/fecha declarados. Rendimiento sobre inversión requiere valor base y gastos suficientes; mientras no existan, llamarlo resultado neto, no rendimiento porcentual |
| ¿Dónde está mi cartera? | Barras por localidad y mapa opcional | R17 posterior. Valor por m² solo con superficie válida, moneda homogénea y muestra visible; no dar estimaciones de mercado |

**Presentación:** cuatro indicadores financieros principales como máximo en el primer bloque; debajo tendencia de 6/12 meses y pendientes accionables. Sin gráficos decorativos ni colores que sean la única explicación. Tabla accesible y exportación de los mismos datos como alternativa.

**Historia y datos faltantes:** no dibujar ceros como hechos donde todavía no hay datos confiables; diferenciar “cero registrado” de “sin información”. Variación porcentual contra base cero se expresa como “Sin base comparable”. No prometer ocupación histórica, honorarios percibidos o mora histórica si los registros no permiten reconstruirlos.

## Criterios comunes para cada entrega

- Una tarea se divide en entregas pequeñas; el orden final es de prioridades, no una promesa de que cada fila entra en un solo cambio.
- Interfaz con el estilo actual, lenguaje claro, teclado/móvil, errores útiles y confirmación del resultado. Confirmación adicional solo para operaciones cuyo impacto la justifica.
- Consultar lo necesario, cargar detalle al abrir, conservar filtros y evitar recargar toda la pantalla por un cobro. Sin sustituir comprobaciones del servidor por actualizaciones optimistas de dinero.
- Probar reglas financieras, permisos y operaciones concurrentes cuando se tocan; para una mejora visual simple basta la validación apropiada de compilación y flujo.
- Cada cambio declara migración, compatibilidad con datos existentes y efecto sobre consultas. Evitar columnas nuevas sin uso claro y no sumar dependencias por comodidad.
- Definir actor y permiso: cliente comprador = inmobiliaria; sus empleados tienen permisos; propietario/inquilino no recibe un portal automáticamente.
- Actualizar este documento con estado y evidencia de cierre. Ninguna tarea queda marcada como terminada solo por escribir su propuesta.

## Lista final — qué haría primero, segundo y después

Este es el único orden vigente. Las prioridades iniciales cambian porque ahora el objetivo incluye vender instalaciones independientes. Primero una base verificable, luego el flujo diario y estadísticas; después herramientas complementarias. No se incluye IA ni una conversión a plataforma de empresas compartidas.

| Paso | Entrega que encararía | ID | Resultado concreto para darla por cerrada |
| --- | --- | --- | --- |
| 1 | Levantar y verificar el circuito actual con datos de prueba | R28-A / R25-A | Base conectada, propiedad → contrato → cargo → pago parcial → recibo → liquidación → transferencia; errores reales registrados y tiempos medidos. Corregir bloqueantes encontrados antes de avanzar |
| 2 | Preparar configuración por inmobiliaria e instalación limpia | R26-A/B | Nombre/logo/datos propios y primer administrador sin datos de desarrollo; base/archivos/secretos independientes. Conservar la instalación actual |
| 3 | Optimizar primero la consulta de Alquileres y cobros | R25-B/C | Paginación/filtros del servidor, detalle a demanda, totales completos y comparación con la línea base. Extender el patrón a personas/propiedades en cambios posteriores |
| 4 | Unificar reglas financieras y trazabilidad esencial | R28 | Parciales, vencidos, extras, fechas, anulaciones y copropiedad conciliados entre vistas; auditoría de movimientos y correcciones |
| 5 | Ficha del inquilino y reporte de deuda útil | R01 | Saldo por moneda, antigüedad, cuotas y enlaces a pagos; vista global de vencidos que no se limita al mes actual |
| 6 | Ficha del propietario y estado de su dinero | R02 | Propiedades/contratos, cobrado por liquidar, neto liquidado, transferido y pendiente con detalle |
| 7 | Formularios de personas y propiedades: lo necesario, bien organizado | R04 | Alta rápida, selectores buscables, validaciones, archivo y opcionales; revisión de contacto/domicilio/identidad y porcentajes. Un formulario por entrega |
| 8 | Documentos de personas y contratos | R21 | Adjuntar desde ficha, categorías, faltantes y revisión con acceso controlado |
| 9 | Extras y deducciones por concepto | R09 | Cobro/liquidación con detalle y comprobante, sin doble conteo ni cambio silencioso de cargos pagados |
| 10 | Planilla mensual unificada y cobros compactos | R10 / R08 | Historial por período con desglose, servicios verificados, saldos y acciones; reutilizar los mismos movimientos |
| 11 | Contratos: filtros, próximos ajustes y ciclo de renovación/cierre | R07 / R12 | Saber qué actualizar/renovar, aplicar el ajuste con el formulario actual y conservar contrato anterior. Separar filtros, panel y renovación en entregas |
| 12 | Dashboard operativo y primeras estadísticas confiables | R13 / R16-A | Cobranza, deuda por antigüedad, dinero por entregar y tareas; gráfico mensual y acceso al detalle. Reutilizar indicadores acordados en R28 |
| 13 | Galería y ficha clara del inmueble | R22 | Portada/miniaturas, información comercial mínima y moneda de referencia explícita |
| 14 | Mapa de cartera con filtros | R05 | Pin corregible, disponibles/alquiladas/por vencer, ficha del marcador; carga solo al abrir |
| 15 | Calendario y seguimiento de tareas | R06 | Vista mensual/agenda de fechas ya registradas, sin generar obligaciones duplicadas |
| 16 | Notas y acuerdos con historial | R03 | Autor, fecha, seguimiento y resolución desde las fichas |
| 17 | Usuarios, permisos y puesta en marcha sencilla | R20 / R29-A | Administrar equipo sin perder último administrador, recorrido inicial breve y datos de ejemplo separados |
| 18 | Respaldos y actualizaciones comprobadas para clientes | R27 / R26-C | Restauración ensayada, versión identificable, salud/errores/cola observables y despliegue repetible. Obligatorio antes de operar datos reales de clientes, aunque se adelante respecto del orden de mejoras visuales |
| 19 | Búsqueda global | R14 | Encontrar persona, inmueble o contrato sin navegar varios módulos; consultas limitadas y permisos del servidor |
| 20 | Proveedores y reclamos de mantenimiento | R23 / R15 | Directorio reutilizable y caso con responsable, fotos, presupuesto, gasto y cierre. Dos entregas separadas |
| 21 | Informes históricos/exportación y carga inicial de cartera | R16-B / R29-B | Reportes por rango con misma base contable e importación con validación/vista previa. Cada informe y cada importador son tareas separadas |
| 22 | Simulador de mora, si las reglas acordadas lo requieren | R11 | Estimación explicada sin modificar deuda hasta confirmar un cargo |
| 23 | Ayuda contextual y pulido de navegación | R18 / R19 | Guías breves y lateral compacto. Accesibilidad y errores claros se trabajan desde cada entrega, no se postergan hasta este paso |
| 24 | Estadísticas de localidad/superficie | R17 | Datos completos, muestra visible y utilidad comprobable; omitir si no aportan decisiones |
| 25 | Edificios y reparto de gastos comunes, solo para clientes que lo necesitan | R24 | Activación opcional, coeficientes/moneda/redondeo y generación sin duplicados; no cargar este módulo a quienes administran alquileres individuales |

**Para comenzar ahora:** paso 1, revisión operativa y medición del circuito existente. Es una tarea acotada que deja una base verificable. Después seguimos el orden anterior, cerrando una entrega cada vez. La primera mejora visible de alto impacto tras esas bases será la ficha del inquilino; las estadísticas llegan cuando sus números puedan explicarse y conciliarse.

**Condición de entrega comercial:** configuración propia, acceso/archivos protegidos, consistencia de dinero, respaldo restaurable y actualización probada son requisitos antes de entregar datos reales, aunque se adelanten partes de los pasos 17–18. El alcance de una primera venta puede ser pequeño; la confiabilidad de ese alcance debe estar comprobada. Vender a miles de instalaciones no es una capacidad validada por estas capturas ni por la compilación actual.

## Entrega supervisable — R01, primera parte · 17/11/2026

- Implementado en Inquilinos y garantes → abrir persona: saldo pendiente y vencido por moneda, cuotas registradas, días de atraso, pago parcial y acceso al contrato/historial. Consulta al abrir una sola ficha; reutiliza el endpoint de deuda existente.
- Conserva estilo actual. No cambia cálculos financieros ni agrega intereses o deuda por meses sin generar; obligaciones como garante excluidas explícitamente.
- Validado: build frontend, prueba de fechas existente y prueba backend de pagos parciales/deuda sobre base temporal SQLite.
- Pendiente: revisar visualmente con el usuario y datos locales. La comprobación de disponibilidad de PostgreSQL devolvió 503; no se afirma que la aplicación esté funcionando con la base real.
- R01 sigue en curso; no se avanzó a otras mejoras.

### Ejemplo para supervisar R01

Inquilinos y garantes → buscar **Demo Saldo Pesos y Dólares** (persona 41), o abrir `/inquilinos?ficha=41`. Dos contratos ficticios, saldo ARS 250.000 y USD 450, ambos con pago parcial y vencimiento 10/11/2026. Carga explícita mediante `backend/scripts/seed_tenant_balance_demo.py`, con respaldo previo y sin modificar clientes existentes. Verificados con el servicio de deuda.

Corrección del diagnóstico de conexión: PostgreSQL local sí responde fuera del aislamiento de herramientas. El 503 previo correspondía a la restricción de acceso del entorno, no demuestra que el servicio estuviera caído.

## Entrega supervisable — R02, primera parte · 17/11/2026

- R01: primera entrega aceptada por el usuario; quedan fuera de esta entrega ampliaciones del legajo. R02: resumen implementado en Propietarios → abrir persona.
- Muestra neto liquidado, transferido y pendiente por moneda, más detalle de liquidaciones con saldo. Consulta al abrir ficha; cálculo Decimal en backend, carga de transferencias en lote y exclusión de anuladas. No presenta cobros sin liquidar como incluidos.
- Validado: build frontend y pruebas de transferencias parciales/completas y anulaciones. Consulta local: Fernando Ferrari (persona 4), neto ARS 1.435.699,56, transferido ARS 556.600 y pendiente ARS 879.099,56 al comprobar.
- Para supervisar: `/propietarios?ficha=4`; reiniciar backend para cargar la ampliación del endpoint si estaba ejecutándose. Revisión visual del usuario pendiente; no se completó todo R02.

## Entrega supervisable — índices oficiales y comisión inicial · 17/11/2026

Solicitada por el usuario: se adelanta consulta oficial de R12 y se incorpora comisión por cierre del contrato.

- Administración mensual sigue en Contrato → Administración (%). La comisión inicial es otro concepto.
- Aumentos → Aplicar aumento → Consulta oficial: IPC nacional de INDEC distribuido por Datos Argentina (serie de niveles 148.3_INIVELNAL_DICI_M_26), o ICL diario BCRA (variable 40, API v4). Descargar y calcular al consultar; aplicar solo al confirmar. Revisar los meses/fechas según el contrato. Se mantiene carga manual explícita.
- Índices persistidos con fuente/fecha y caché de 24 horas. Comprobación de meses completos y mes base IPC, fechas ICL exactas, sin sustitución silenciosa de períodos faltantes. Vista previa vinculada a usuario/contrato, válida por 30 minutos; al aplicar se comprueba base/fecha, duplicados y mensualidades posteriores. El historial conserva los valores usados. No hay aumentos desatendidos ni garantía de que las fuentes externas nunca fallen.
- Comisión inicial → acuerdo por importe final/moneda, parte pagadora y fecha; cobros parciales, medio/referencia, saldo y anulaciones con motivo. No forma parte del alquiler ni del dinero del propietario; no se descuenta automáticamente de sus liquidaciones.
- Resultados suma solo cobros de comisión inicial no anulados por su fecha y moneda, en indicador/columna separados. Un acuerdo sin cobrar no se considera ingreso. No es facturación fiscal ni transferencia bancaria automática.
- Respaldo de base local y migración a a74e90c857ab aplicados; sin modificar rentas/cuotas reales existentes.
- Ejemplo ficticio contrato 27: “DEMO · Índices y comisión”, persona “Demo Índices y Comisión”. Renta ARS 350.000, administración 5%, sin mensualidades. Comisión inicial ARS 50.000; cobro ficticio ARS 20.000 del 01/01/2026; pendiente ARS 30.000. El ingreso aparece en enero de Resultados 2026.
- Consultas reales comprobadas, sin aplicar aumentos: ICL 01/01/2026 → 01/04/2026 da ARS 371.793,13; IPC enero–marzo 2026 aplicable 01/04/2026 da ARS 383.048,02. Revisar la vista previa vigente ante revisiones de fuentes.
- Validación: build frontend, prueba de fechas, seis pruebas nuevas en PostgreSQL temporal (incluye dos cobros simultáneos que no pueden exceder el saldo), y 14 pruebas existentes de workspace. Migración/reversión/reaplicación en SQLite temporal y upgrade PostgreSQL local comprobados.
- Suite general: 13 fallos de correo/registro/configuración (6 fallos, 7 errores) reproducidos también contra HEAD en copia temporal sin estos cambios. No se modificaron esos flujos. Las pruebas anteriores que necesitan PostgreSQL descartable se omiten por defecto; la concurrencia nueva se comprobó en un servidor PostgreSQL temporal privado y eliminado al terminar.
- Para supervisar: reiniciar backend con python run.py y abrir `/contratos?ficha=27`; revisar Comisión inicial y Aumentos → Aplicar aumento. Revisión visual del usuario pendiente.


## Corrección supervisable — fecha de aumentos · 17/11/2026

- Se elimina la obligación de aplicar el aumento el día 1. La fecha debe estar dentro de la vigencia y después del inicio del contrato.
- Si cae dentro del período, se elige cómo cobrar según lo acordado: proporcional por días reales, importe nuevo completo o desde el próximo período. Puede guardarse la preferencia en el contrato. Vista previa obligatoria antes de confirmar, tanto manual como oficial.
- Se admiten mes calendario y períodos desde el día de inicio (ej. 15 al 14). Los contratos existentes conservan mes calendario; no se cambian mensualidades registradas. Se bloquea un aumento que afecte mensualidades existentes; las nuevas guardan su cálculo. No incluye base automática de 30 días.
- Fechas de índices parten del inicio/último aumento registrado; el calendario recupera el día 31 después de meses cortos.
- Validación: 8 pruebas nuevas en PostgreSQL temporal, 14 existentes de workspace, build frontend y prueba de períodos frontend correctos.
- Respaldo previo y migración local b85fa1d968bc aplicados. Demo contrato 28: “DEMO · Aumento día 15”, ARS 300.000, fecha propuesta 15/04/2026, porcentaje manual 20%, proporcional. Vista previa: nueva renta ARS 360.000; abril ARS 332.000 (14 días anteriores + 16 nuevos). No se aplicó el aumento ni se generaron cuotas en esa demo.
- Supervisar `/contratos?ficha=28`, Aumentos → Aplicar aumento. Reiniciar backend si seguía ejecutándose. Todos los contratos locales son de prueba, según autorización explícita del usuario.


## R02 — cobrado pendiente de liquidar · 17/11/2026

- Se agrega un único dato a la ficha del propietario, separado por moneda: cobros vigentes disponibles para liquidar según su participación, menos importes brutos ya liquidados. Usa los mismos límites de disponibilidad del circuito existente; no estima un neto antes de descontar honorarios/gastos. No modifica operaciones ni requiere migración.
- Ejemplo local consultado: Fernando Ferrari, persona 4, ARS 307.360 cobrado pendiente de liquidar; ARS 879.099,56 ya liquidado pendiente de transferir. Abrir `/propietarios?ficha=4`.
- Validación: 30 pruebas de administración (27 correctas, 3 de concurrencia omitidas por requerir PostgreSQL temporal), con caso nuevo de copropiedad, liquidación parcial, anulaciones y ARS/USD; build frontend correcto.


## R04 — primera entrega: formulario de personas · 17/11/2026

- Cambio limitado a PersonForm: identificación/contacto separados; nombre/apellido obligatorios señalados; datos bancarios juntos y laborales aparte, ambos opcionales desplegables y abiertos al editar si ya contienen datos. Se conservan los 15 campos y el mismo guardado para propietarios, inquilinos y garantes, incluido el alta desde contratos.
- CBU inválido se informa junto al campo antes de guardar, abre la sección y enfoca el dato conservando lo escrito. Nombre/apellido no admiten solo espacios. Sin cambios de esquema, endpoints ni datos locales.
- Validado: build frontend y renderizado del contenido para las tres altas y edición con valores existentes; 15 campos presentes, solo dos obligatorios. Diálogo del navegador excluido de la comprobación de renderizado; revisión visual del usuario pendiente.
- Supervisar Personas/Inquilinos o Propietarios → Nuevo o Editar. Siguiente entrega R04: revisar formulario de propiedades por separado. Teléfono alternativo, archivo y datos adicionales quedan pendientes de una necesidad concreta.


## Punto de reanudación para la próxima sesión · 17/11/2026

**Siguiente entrega acordada: R04, revisar exclusivamente el formulario de propiedades.** Leer primero PropertyForm y contrastar con el modelo y validaciones existentes; seleccionar una mejora pequeña de claridad/campos requeridos/validaciones. No rehacer formularios ni agregar datos sin necesidad. Mostrar dónde supervisarla y actualizar este MD. Después de la revisión de propiedades, corresponde R21 (documentos de personas y contratos), por entregas pequeñas.

Contexto vigente: una instalación y base independientes por inmobiliaria; todos los contratos locales son de prueba y el usuario autoriza tocarlos cuando sea necesario. Usuario solicita cambios mínimos, rápidos, visibles y supervisables; conservar lo que funciona, evitar desvíos y expansiones de alcance. Hay trabajo previo sin commit: no revertir globalmente ni confundir todo el diff con el cambio actual.

Entregas recientes: R01 resumen de deuda por moneda; R02 resumen de propietario con cobrado bruto por liquidar, neto liquidado, transferido y saldo; consulta oficial IPC/ICL y carga manual con confirmación, comisión inicial separada de administración; corrección de fechas intermedias y vista previa de cobro; R04 primera entrega solo PersonForm. No dar por completos todos los puntos del roadmap ni asumir que los pasos iniciales 1–4 están cerrados.

Revisión pendiente con el cliente: índices/frecuencias usados, períodos calendario o desde inicio, días reales o base de 30, tratamiento de aumentos intermedios, honorarios y comisión inicial. RIPTE/Otro guardan nombre pero no tienen consulta automática; base fija de 30 días no implementada; aumentos no se aplican desatendidos. No ampliar esto sin una solicitud concreta.

Ejemplos locales: persona 41 deuda ARS/USD; propietario 4 Fernando Ferrari (última consulta: ARS 307.360 bruto por liquidar y ARS 879.099,56 liquidado por entregar); contrato 27 índices/comisión; contrato 28 aumento del 15/04/2026, manual 20%, ARS 300.000→360.000, abril proporcional ARS 332.000, sin aplicar en la demo. Revisar datos vigentes si se modificaron.

Validaciones: builds correctos y pruebas específicas de finanzas/índices/aumentos aprobadas; 13 fallos de correo/registro/configuración de la suite general reproducidos también contra HEAD sin estos cambios, pendientes ajenos a estas entregas. No afirmar que toda la suite pasa. Cambios de PersonForm comprobados por build/renderizado de contenido; revisión visual pendiente. Migraciones locales a74e90c857ab y b85fa1d968bc aplicadas con respaldo.
