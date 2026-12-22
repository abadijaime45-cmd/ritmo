# Ritmo: propuesta de producto

Estado: **MVP funcional**. Lo marcado como «pendiente» no existe todavía en la app.

## 1. Resumen mejorado del producto

Ritmo es un registro personal de hábitos que distingue entre un día malo, uno normal y uno muy bueno, y que comprueba si esos hábitos te acercan a tus objetivos.

Tres cambios sobre tu idea original:

- **El mínimo es la pieza central.** Cada hábito tiene mínimo, meta e ideal. Cumplir el mínimo mantiene la racha y da casi los mismos puntos.
- **Los objetivos se contrastan.** La app compara avance, tiempo transcurrido y cumplimiento, y avisa si haces los hábitos pero el objetivo no se mueve.
- **Primero local.** Los datos viven en tu dispositivo. La sincronización es opcional y va cifrada a un repositorio privado tuyo, sin servidor propio.

## 2. Problema y perfil del usuario

Las apps de hábitos suelen tratar un día imperfecto como un fracaso, y sus estadísticas no dicen qué cambiar. El usuario es una sola persona que quiere combinar hábitos, gimnasio y objetivos, registra sobre todo desde el móvil en segundos y revisa con calma una vez por semana.

## 3. Suposiciones

- Una persona, en español, con kilos y semanas que empiezan en lunes.
- Que los datos sean privados importa más que tenerlos sincronizados.
- Se usa en móvil y ordenador, con una cuenta de GitHub ya existente.
- No hay presupuesto mensual ni ganas de administrar un servidor.
- El gimnasio es sobre todo de fuerza, con algo de cardio.

## 4. Funciones imprescindibles

| Función | Estado |
|---|---|
| Crear, editar, pausar, archivar y eliminar hábitos | Hecho |
| Siete tipos de seguimiento y cinco frecuencias | Hecho |
| Mínimo, meta e ideal | Hecho |
| Registro en uno o dos toques, con deshacer | Hecho |
| Corregir días anteriores | Hecho |
| Calendario de día, semana, mes y año | Hecho |
| Rachas, récords y cumplimiento por periodo, categoría, hábito y objetivo | Hecho |
| Objetivos con hitos, prioridad, dificultad y hábitos vinculados | Hecho |
| Gimnasio: rutinas, series, historial, récords, comparación, progresión, descanso | Hecho |
| Reflexión, ánimo, energía, revisión semanal y mensual | Hecho |
| Copias, importación, CSV, modo oscuro, uso sin conexión | Hecho |
| Sincronización cifrada entre dispositivos | Hecho |
| Recordatorios | **Parcial**: con la app abierta, o exportados a tu calendario |

## 5. Funciones para versiones futuras

| Función | Por qué se aplaza |
|---|---|
| Cuentas para otras personas | Obligan a tener servidor, autenticación y obligaciones legales |
| Avisos push con la app cerrada | Necesitan servidor |
| Apple Health y Health Connect | No son accesibles desde una web; requieren app nativa o puente |
| Resumen anual narrado | No tiene sentido sin un año de datos |
| Plantillas compartidas o funciones sociales | No resuelven tu problema y pueden generar comparación |

## 6. Propuesta de MVP

Lo construido permite cerrar el ciclo completo: definir → registrar → ver → ajustar. La gamificación viene activada, se puede apagar y se calcula siempre desde los registros. Fuera quedan cuentas y push. El ayudante de IA se añadió después (apartado 12).

## 7. Flujo principal

1. Primera vez: eliges dos o tres plantillas o creas un hábito.
2. Cada día: abres Hoy, tocas ✓ o +, y anotas el ánimo si quieres.
3. Entrenamiento: Gimnasio → Empezar rutina → marcas series → Terminar. El hábito de gimnasio se cumple solo.
4. Cada semana: Reflexión → Hacer revisión, con los hechos delante y un único cambio.
5. Si aparece una sugerencia: la aceptas (se abre el formulario para que la modifiques) o la rechazas.

## 8. Mapa de pantallas

- **Hoy**: también hace de inicio. Unirlas evita un paso antes de registrar.
- **Calendario**: semana, mes, año; el día abre Hoy en esa fecha.
- **Hábitos** → ficha con historial → edición. Búsqueda, filtros y categorías.
- **Objetivos** → edición, hitos, valor.
- **Gimnasio** → Entrenar, Historial, Ejercicios → detalle y comparación.
- **Progreso**: estadísticas y sugerencias.
- **Reflexión**: diario y revisiones.
- **Logros**: nivel, recompensas, desafíos, insignias.
- **Ajustes**: preferencias, recordatorios, copias, privacidad. Sustituye al perfil, porque no hay cuenta.

## 9. Diseño visual y componentes

- Un solo color de acento, verde, reservado para «cumplido». El resto es neutro.
- **Barra de tres marcas** en cada hábito: muestra de un vistazo dónde están mínimo y meta.
- Sin rojo para los fallos: un día vacío es gris.
- Tipografía del sistema: carga al instante y respeta el tamaño configurado.
- Componentes: fila de hábito, tarjeta, selector segmentado, ficha, gráfica con tabla de datos, diálogo, aviso con deshacer.
- Barra lateral en ordenador, barra inferior en móvil. Botones principales de unos 44 px, foco visible, etiquetas para lectores de pantalla y respeto a «reducir movimiento».

## 10. Modelo de datos

| Entidad | Campos principales | Relación |
|---|---|---|
| Preferencias | aspecto, gamificación, fin del día, última copia | Única |
| Categoría | nombre, color | 1 → N hábitos |
| Hábito | nombre, tipo, unidad, paso, momento, recordatorio, inicio, pausas, `config[]` | 1 → N registros |
| `config` | desde, frecuencia, metas | Dentro del hábito |
| Registro diario | hábito, fecha, valor, actividades, descanso, nota | Id = `hábito\|fecha` |
| Objetivo | título, plazo, fechas, prioridad, dificultad, forma de medir | N ↔ N hábitos |
| Hito | título, hecho, fecha | Dentro del objetivo |
| Ejercicio | nombre, tipo, rango de repeticiones, salto de peso | 1 → N en rutinas y entrenamientos |
| Rutina | nombre, días, descanso, ejercicios | 1 → N entrenamientos |
| Entrenamiento | fecha, estado, duración, energía, nota | Contiene ejercicios y series |
| Serie | peso, repeticiones, segundos, minutos, km, esfuerzo, hecha | Dentro del entrenamiento |
| Reflexión | fecha, ánimo, energía, texto | Id = fecha |
| Revisión | tipo, inicio del periodo, tres respuestas | Id = `tipo\|inicio` |
| Recompensa / Desafío | coste y canjes / hábito, veces y plazo | |
| Decisión | sugerencia, aceptada o rechazada, fecha | |
| Marca de borrado | elemento y momento | Evita que otro dispositivo recupere lo eliminado |

El **usuario** no es una entidad mientras no haya cuentas. El **recordatorio** es un campo del hábito. Las **insignias**, puntos, rachas y récords se calculan y no se guardan. Las **propuestas del ayudante** se guardan en `plans`, con su origen, los datos usados, los motivos y si se aceptaron.

Cómo se evitan incoherencias:

- La clave `hábito|fecha` hace imposible tener dos registros del mismo hábito el mismo día.
- Cambiar una meta añade un tramo a `config`; el pasado se evalúa con las reglas de entonces.
- El tipo de un hábito se bloquea cuando ya tiene registros.
- Cada acción es una transacción: se guarda entera o no se guarda.
- Las fechas son texto `AAAA-MM-DD`, sin zonas horarias.
- Un entrenamiento cumple el hábito al calcular, sin crear un registro duplicado.
- Las importaciones se validan antes de tocar nada y se guarda una copia previa.

## 11. Arquitectura técnica

**Actual**

| Pieza | Elección | Motivo |
|---|---|---|
| Frontend | HTML, CSS y JavaScript sin dependencias | Nada que instalar ni actualizar; seguirá abriendo dentro de años |
| Backend | Ninguno | Una persona y datos sensibles: menos superficie de ataque y cero coste |
| Base de datos | IndexedDB | Persistente, transaccional y disponible sin conexión |
| Gráficas | SVG propio | Pocas formas, accesibles y sin librería |
| Sincronización | Archivo cifrado en un repositorio privado | Sin otro proveedor; cada elemento se fusiona por su último cambio |
| Sin conexión | Service worker y manifiesto | Instalable como PWA |
| Pruebas | Motor JavaScript de macOS o navegador | Sin instalar Node |
| Despliegue | Cualquier alojamiento estático con HTTPS | GitHub Pages o similar |

El límite de esta elección: si la interfaz crece mucho, mantener HTML en plantillas será incómodo. La lógica está separada para poder migrar solo las pantallas.

**Si la usan más personas**: TypeScript con React para la interfaz, y PostgreSQL gestionado con reglas de acceso por fila y autenticación incluida (por ejemplo, Supabase). Relacional porque los datos lo son. Las claves actuales sirven como claves únicas y `updatedAt` permite resolver conflictos por registro. Un proceso programado enviaría los avisos push.

**Integraciones**: el calendario ya funciona por archivo `.ics`. Para Apple Health y Health Connect, envolver la web con Capacitor y leer solo pasos, sueño y entrenamientos, con permiso por cada dato.

## 12. Inteligencia artificial

**Qué hay hoy**: un ayudante que propone rutinas, menús y respuestas. Funciona copiando y pegando en cualquier IA, o conectado a Claude con una clave propia. Enseña el texto exacto que se envía, separa los datos usados de los motivos y no guarda nada hasta que la persona lo acepta o lo cambia. No propone planes a menores de 14 años ni si hay una enfermedad, un embarazo o una lesión seria; rechaza menús por debajo de 1.500 kcal, no da calorías a menores de 18 y avisa si un plato parece chocar con una alergia.

Aparte, la app calcula patrones y sugerencias con reglas fijas y lo indica en cada tarjeta.

| Ya cubierto por reglas | Umbral |
|---|---|
| Hábito demasiado exigente | Menos del 50 % en 4 semanas, con al menos 10 ocasiones |
| Hábito que se queda corto | 90 % cumplido y 60 % de esas veces en el ideal |
| Día de la semana flojo | 30 puntos menos que el resto, con 5 ocasiones o más |
| Relación con el ánimo | 10 días o más en cada grupo y diferencia clara |

**Pendiente con IA**: convertir un objetivo en hitos y hábitos, redactar el resumen mensual y preparar preguntas de reflexión según lo escrito.

Condiciones: consentimiento explícito y revocable; enviar totales y no el diario; separar en pantalla hechos, patrones y sugerencias; mostrar el porqué; nada se aplica sin tu confirmación; sin consejos médicos. La clave vive en el navegador porque la app es de una sola persona y no tiene servidor; si la usan más personas, debe pasar a un servidor.

## 13. Privacidad y seguridad

**Hecho**: sin sincronización, los datos no salen del dispositivo; con ella, salen cifrados hacia GitHub; al ayudante solo se envía lo que se ve en pantalla y al pulsar el botón. La política de seguridad solo permite GitHub y la API de Claude como destinos; los textos se escapan para impedir código inyectado; copia cifrada con AES-GCM y frase propia; exportación y borrado completos.

**Límites que debes conocer**: no hay contraseña de acceso, así que protege quien protege tu ordenador; los datos no están cifrados en el disco; la copia normal tampoco. La clave de GitHub se guarda en el navegador; limita su acceso a un solo repositorio.

**Antes de publicarla para otras personas con cuentas**: los datos de salud y los religiosos (como «rezar») son de categoría especial en el RGPD. Harían falta consentimiento explícito, política de privacidad, contratos con proveedores, alojamiento en la UE, registro de actividades, evaluación de impacto y asesoría legal. También passkeys o códigos de un solo uso, sesiones revocables y reglas de acceso por fila.

## 14. Métricas útiles

Para ti, dentro de la app:

- **Cumplimiento con tendencia**: ¿voy mejor que el periodo anterior?
- **Cumplimiento por día de la semana**: ¿qué día debo aligerar?
- **Hábitos por debajo del 30 %**: ¿qué bajo, pauso o archivo?
- **Avance frente a tiempo**: ¿llego al objetivo?

Para saber si el producto funciona: días con registro por semana, tiempo de registro diario (meta: menos de un minuto), vueltas tras un fallo en 48 horas y revisiones semanales hechas. No se mide nada automáticamente.

## 15. Riesgos y soluciones

| Riesgo | Solución |
|---|---|
| Perder los datos del navegador | Copia diaria interna, aviso a los 30 días sin descargar, almacenamiento persistente |
| Empezar con demasiados hábitos | El inicio propone dos o tres |
| Obsesión con la racha | Mínimos, 3 descansos al mes, pausas e insignia por volver |
| Conclusiones falsas de pocos datos | Tamaños mínimos y aviso de correlación |
| Progresión insegura en el gimnasio | Máximo 10 % de subida; se detiene si anotas dolor; retoma más ligero tras 3 semanas |
| Registrar cuesta demasiado | Un toque desde Hoy |
| Dos dispositivos con datos distintos | Sincronización automática; en un conflicto gana lo más reciente |

## 16. Plan por fases

| Fase | Contenido | Se avanza cuando |
|---|---|---|
| 1. MVP | Lo descrito en el punto 4 | Hecho |
| 2. Uso real | 3 o 4 semanas usándola; ajustar fricciones; publicarla con HTTPS para el móvil | Registras 5 días o más por semana |
| 3. Sincronización | Archivo cifrado y fusión automática | Hecho; faltan los avisos push |
| 4. Más IA | Resumen mensual, dividir objetivos | Hay 8 semanas de datos |
| 5. Integraciones | App con Capacitor, pasos, sueño, reloj | Registrar a mano es lo que más molesta |

## 17. Criterios de aceptación

| Función | Se considera correcta si… |
|---|---|
| Hábitos | No se guarda con mínimo mayor que la meta, sin días elegidos o sin nombre |
| Registro | Un toque completa; deshacer restaura el valor anterior exacto |
| Rachas | Hoy pendiente no la rompe; un descanso ni suma ni rompe; un día no previsto no cuenta |
| Cuotas | «3 por semana» solo falla cuando ya no quedan días suficientes |
| Cambio de meta | Los días anteriores conservan su resultado |
| Objetivos | El avance sale de hitos, de un número o de la suma de un hábito |
| Gimnasio | Solo cuentan las series hechas; terminar cumple el hábito; con dolor no hay progresión |
| Copias | Un archivo dañado no cambia nada; combinar no duplica |
| Privacidad | Solo se conecta a GitHub, y únicamente si activas la sincronización |
| Sin conexión | Tras la primera visita, abre y guarda sin servidor |
| Móvil | Ninguna pantalla se desborda a 375 px |

Las reglas de cálculo tienen pruebas automáticas en `tests/`. Las pantallas se comprobaron en el navegador durante el desarrollo, pero no tienen pruebas automáticas propias.

## 18. Ideas adicionales

**Ya incluidas**: hora de fin del día para quien trasnocha, momento del día, pausa por enfermedad o viaje, insignia por retomar y resumen para llevar a una IA.

**Para considerar**:

- Hábitos de reducción, como «menos de 2 cafés».
- Plan «si pasa X, haré Y» en cada hábito.
- Temporizador integrado para meditar o estudiar.
- Modo viaje, que deja solo los mínimos.
- Biblioteca de lecturas con libro y página actual.
- Experimentos de dos semanas: cambiar una cosa y comparar antes y después.

## Preguntas para la segunda versión

1. ¿Qué dos o tres hábitos quieres sostener primero, y cuál sería su mínimo en un día malo?
2. ¿Te basta con copiar y pegar en el ayudante, o te compensa pagar la conexión directa?
3. ¿Usas reloj o Apple Health? Decide si merece la pena una app nativa.
