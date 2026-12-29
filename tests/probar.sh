#!/bin/sh
# Ejecuta las pruebas con el motor JavaScript que ya trae macOS.
cd "$(dirname "$0")/.." || exit 1
/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc js/logic.js js/ejercicios.js js/ideas.js js/fotos.js tests/tests.js -e 'print(testReport); if (testFailed) quit(1)'
v=$(sed -n "s/.*'ritmo-v\([0-9]*\)'.*/\1/p" sw.js); n=$(grep -c "?v=$v\"" index.html); t=$(grep -cE 'src="js/|href="css/' index.html)
[ "$n" = "$t" ] && echo "versión $v igual en index.html y sw.js" || { echo "FALLA: versiones distintas en index.html y sw.js"; exit 1; }
