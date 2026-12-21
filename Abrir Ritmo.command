#!/bin/sh
# Doble clic para abrir Ritmo. Solo es accesible desde este ordenador.
cd "$(dirname "$0")" || exit 1
URL="http://localhost:5178/"
if curl -s "$URL" | grep -q "<title>Ritmo</title>"; then open "$URL"; exit 0; fi
(sleep 1; open "$URL") &
echo "Ritmo está abierto en $URL"
echo "Puedes cerrar esta ventana cuando termines."
exec python3 -m http.server 5178 --bind 127.0.0.1
