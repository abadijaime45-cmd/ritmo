#!/bin/sh
# Prepara claude/index.html, la entrada de la versión que se publica en la cuenta de Claude.
# Sin CSP propia, manifiesto ni «?v=»: de eso se encarga claude.ai.
cd "$(dirname "$0")/.." || exit 1
sed -e '/Content-Security-Policy/d' -e '/rel="manifest"/d' -e '/name="referrer"/d' -e '/name="description"/d' -e '/js\/avisos.js/d' -e 's/?v=[0-9]*//' -e 's/,viewport-fit=cover//' \
  -e 's#<title>Ritmo</title>#<title>Ritmo</title>\n<meta name="claude:search" content="Ritmo es una app personal de hábitos, entrenamientos y comida, en español. Se eligen hábitos, se marcan cada día, se anotan kilos y repeticiones por músculo y se ve la mejora semana a semana. También se apunta lo que se come cada día. Habit tracker, gym log and food diary.">#' \
  -e 's#<script src="js/registro.js"></script>#<script src="js/registro.js"></script>\n<script src="js/claude.js"></script>#' index.html > claude/index.html
grep -c '<script src' claude/index.html
