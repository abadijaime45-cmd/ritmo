# Ritmo

Hábitos, entrenamientos y menús. Funciona en el navegador y guarda todo en tu dispositivo. Si quieres, sincroniza una copia cifrada entre el móvil y el ordenador.

## Abrirla en el Mac

Haz doble clic en **Abrir Ritmo.command**. Se abre en `http://localhost:5178/`.

- Si macOS pregunta si Terminal puede acceder al Escritorio, acepta: sin ese permiso la página dará «404 File not found». Se cambia en Ajustes del Sistema → Privacidad y seguridad → Archivos y carpetas → Terminal.
- Usa siempre el mismo navegador: cada uno guarda sus propios datos.
- Para tenerla como app: en Safari, Archivo → Añadir al Dock; en Chrome, el icono de instalar de la barra de direcciones. En Safari conviene hacerlo, porque puede borrar los datos de webs que no visitas durante días.

## Primer uso

La primera vez, Ritmo te pide tu nombre, tu meta y tus primeros hábitos. Después entra directamente. No hay correo ni contraseña: el registro está en ese navegador, y se lleva a otro dispositivo con la sincronización o una copia.

## Usarla en el móvil

Abre la dirección HTTPS donde esté publicada y añádela a la pantalla de inicio (en iPhone: Compartir → Añadir a pantalla de inicio). En iPhone, conéctala **desde el icono ya instalado**: Safari y la app instalada guardan datos por separado.

Usa la misma dirección en el ordenador. `localhost` y la dirección publicada también guardan datos por separado.

## Sincronizar móvil y ordenador

1. Crea en GitHub un repositorio **privado** y vacío llamado `ritmo-datos`.
2. Crea una clave en GitHub → Settings → Developer settings → Fine-grained tokens. En «Repository access» elige solo `ritmo-datos`; en «Permissions», añade «Contents» con «Read and write».
3. En Ritmo: Ajustes → Sincronización → Conectar. Escribe el repositorio, la clave y una frase larga.
4. En el otro dispositivo repite el paso 3 con la misma clave y la misma frase, antes de crear hábitos.

Se sincroniza al abrir, unos segundos después de cada cambio y cada cinco minutos. Si cambias lo mismo en los dos sitios, gana lo más reciente. Los datos se cifran antes de salir; sin la frase no se pueden leer. Si pierdes un dispositivo, revoca la clave en GitHub.

## Ayudante de IA

Propone rutinas, menús semanales y respuestas a partir de tu meta y los datos que le des. Nada se guarda hasta que lo aceptas, y puedes cambiarlo antes. Hay dos formas de usarlo:

- **Gratis, copiando y pegando:** Ritmo prepara la petición, la pegas en la IA que uses y traes la respuesta.
- **Conectado a Claude:** creas una clave en la [consola de Claude](https://platform.claude.com/keys/api-keys) y la pegas en Ritmo → Ayudante → Conectar Claude. Se paga según el uso. Pon un límite de gasto en la consola.

La clave se guarda sin cifrar en ese navegador y no entra en las copias ni en la sincronización: hay que ponerla en cada dispositivo. Otra web tuya publicada bajo la misma dirección `github.io` podría leerla. Para anularla, bórrala en la consola.

La IA puede equivocarse y no sustituye a un profesional sanitario.

## Copias de seguridad

Descarga una de vez en cuando desde Ajustes. Si borras los datos del navegador, es la única forma de recuperarlos. La copia normal se puede leer; la cifrada necesita tu frase.

## Pruebas

```bash
tests/probar.sh
```

También puedes abrir `http://localhost:5178/tests/`.

## Carpetas

| Ruta | Contenido |
|---|---|
| `js/logic.js` | Reglas: frecuencias, rachas, estadísticas, progresión, copias |
| `js/db.js` | Almacenamiento y cifrado |
| `js/sync.js` | Sincronización cifrada |
| `js/ia.js` | Reglas del ayudante, comprobación de respuestas y conexión con Claude |
| `js/ayudante.js` | Pantalla del ayudante |
| `js/registro.js` | Bienvenida y registro de una persona nueva |
| `js/views.js` | Resto de pantallas |
| `js/app.js` | Acciones y arranque |
| `js/ui.js` | Utilidades y gráficas |
| `js/demo.js` | Plantillas y datos de demostración |
| `sw.js` | Funcionamiento sin conexión |
| `docs/PROPUESTA.md` | Análisis de producto y plan |
