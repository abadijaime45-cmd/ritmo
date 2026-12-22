#!/bin/sh
# Ejecuta las pruebas con el motor JavaScript que ya trae macOS.
cd "$(dirname "$0")/.." || exit 1
/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc js/logic.js js/ia.js tests/tests.js -e 'print(testReport); if (testFailed) quit(1)'
