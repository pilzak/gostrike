#!/bin/bash
# Sestaví server a spustí testy v prohlížeči (Playwright, softwarové kreslení, takže jsou pomalé).
# Použití: tools/test/vse.sh [test.py …]   bez parametrů všechny; výpis chyb začíná slovem CHYBA, na konci "CHYBY []" = v pořádku.
cd "$(dirname "$0")/../.." || exit 1
gofmt -l .; go vet . && go test . || exit 1
APP=$(mktemp -d)/app; export APP; go build -o "$APP" . || exit 1
D=$PWD/tools/test; cd "$(dirname "$APP")" || exit 1; export PYTHONPATH=$D PYTHONDONTWRITEBYTECODE=1
for t in ${*:-sit.py ucty.py konec.py vitez.py obsidian.py zbrane.py mise.py inventar.py armsrace.py armsrace_sit.py armsrace_statistiky.py cesty.py chuze.py zatez.py dotyk.py lobby.py}; do
  echo "== $t"; timeout -k 5 ${T:-580} python3 -u "$D/$t" < /dev/null 2>&1 | grep -v 'GL Driver\|FAILED' | cut -c1-700; pkill -f "$APP"
done; true
