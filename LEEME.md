# Ritmo

Hábitos, objetivos y entrenamientos. Funciona en el navegador y guarda todo en tu dispositivo. Si quieres, sincroniza una copia cifrada entre el móvil y el ordenador.

## Abrirla en el Mac

Haz doble clic en **Abrir Ritmo.command**. Se abre en `http://localhost:5178/`.

- Si macOS pregunta si Terminal puede acceder al Escritorio, acepta: sin ese permiso la página dará «404 File not found». Se cambia en Ajustes del Sistema → Privacidad y seguridad → Archivos y carpetas → Terminal.
- Usa siempre el mismo navegador: cada uno guarda sus propios datos.
- Para tenerla como app: en Safari, Archivo → Añadir al Dock; en Chrome, el icono de instalar de la barra de direcciones. En Safari conviene hacerlo, porque puede borrar los datos de webs que no visitas durante días.

## Usarla en el móvil

Abre la dirección HTTPS donde esté publicada y añádela a la pantalla de inicio (en iPhone: Compartir → Añadir a pantalla de inicio). En iPhone, conéctala **desde el icono ya instalado**: Safari y la app instalada guardan datos por separado.

Usa la misma dirección en el ordenador. `localhost` y la dirección publicada también guardan datos por separado.

## Sincronizar móvil y ordenador

1. Crea en GitHub un repositorio **privado** y vacío llamado `ritmo-datos`.
2. Crea una clave en GitHub → Settings → Developer settings → Fine-grained tokens. En «Repository access» elige solo `ritmo-datos`; en «Permissions», añade «Contents» con «Read and write».
3. En Ritmo: Ajustes → Sincronización → Conectar. Escribe el repositorio, la clave y una frase larga.
4. En el otro dispositivo repite el paso 3 con la misma clave y la misma frase, antes de crear hábitos.

Se sincroniza al abrir, unos segundos después de cada cambio y cada cinco minutos. Si cambias lo mismo en los dos sitios, gana lo más reciente. Los datos se cifran antes de salir; sin la frase no se pueden leer. Si pierdes un dispositivo, revoca la clave en GitHub.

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
| `js/views.js` | Pantallas |
| `js/app.js` | Acciones y arranque |
| `js/ui.js` | Utilidades y gráficas |
| `js/demo.js` | Plantillas y datos de demostración |
| `sw.js` | Funcionamiento sin conexión |
| `docs/PROPUESTA.md` | Análisis de producto y plan |
