#!/usr/bin/env bash
# Veröffentlicht public/ auf den Telekom-Server: lädt nur neue oder geänderte Dateien hoch
# und schaltet erst um, wenn alles vollständig angekommen ist.
# Erwartet HOST, BENUTZER, PORT und SSHPASS (Passwort) als Umgebungsvariablen.
set -euo pipefail
export LC_ALL=C

QUELLE=${QUELLE:-public}
WWW=${WWW:-/home/www}
ZIEL=$WWW/public_html
NEU=$WWW/deploy_neu
STAND=$WWW/deploy_stand.txt   # Prüfsummen der zuletzt veröffentlichten Dateien (außerhalb der Website)

arbeit=$(mktemp -d)
trap 'rm -rf "$arbeit"' EXIT

fern() { sshpass -e ssh -o StrictHostKeyChecking=no -p "${PORT:-22}" "$BENUTZER@$HOST" "$@"; }
# -O: klassisches scp, wie beim bisherigen Upload
hochladen() { sshpass -e scp -O -r -q -o StrictHostKeyChecking=no -P "${PORT:-22}" "$1"/* "$BENUTZER@$HOST:$2"; }

# ohne Startseite niemals veröffentlichen, sonst würde die Website geleert
test -s "$QUELLE/index.html"
(cd "$QUELLE" && find . -type f ! -path './.*' -exec sha1sum {} + | sort) > "$arbeit/neu"

# Stand auf dem Server: nur Einträge, deren Datei dort noch vorhanden ist
fern "bash -s" > "$arbeit/alt" <<ENDE
set -eu
rm -rf $NEU
mkdir -p $NEU
if [ -f $STAND ]; then
  cd $ZIEL
  while IFS= read -r zeile; do
    if [ -f "\${zeile:42}" ]; then printf '%s\n' "\$zeile"; fi
  done < $STAND
fi
ENDE

comm -13 <(sort "$arbeit/alt") "$arbeit/neu" | cut -c43- > "$arbeit/geaendert"
gesamt=$(wc -l < "$arbeit/neu" | tr -d ' ')
anzahl=$(wc -l < "$arbeit/geaendert" | tr -d ' ')
echo "Hochzuladen: $anzahl von $gesamt Dateien"

mkdir "$arbeit/hoch"
while IFS= read -r datei; do
  mkdir -p "$arbeit/hoch/$(dirname "$datei")"
  cp "$QUELLE/$datei" "$arbeit/hoch/$datei"
done < "$arbeit/geaendert"
if [ "$anzahl" -gt 0 ]; then hochladen "$arbeit/hoch" "$NEU"; fi
fern "cat > $STAND.neu" < "$arbeit/neu"

# Formular-Backend liegt neben der Website (nicht öffentlich abrufbar)
if [ -d formular ]; then
  fern "rm -rf $WWW/formular_neu && mkdir -p $WWW/formular_neu"
  hochladen formular "$WWW/formular_neu"
  fern "test -f $WWW/formular_neu/api.php && rm -rf $WWW/formular && mv $WWW/formular_neu $WWW/formular"
  echo "Formular-Backend aktualisiert."
fi

# Umschalten
fern "bash -s" <<ENDE
set -euo pipefail
# erst prüfen, ob der Upload vollständig ist; sonst bleibt die Website unverändert
test "\$(find $NEU -type f | wc -l)" -eq $anzahl
test "\$(wc -l < $STAND.neu)" -eq $gesamt
# bricht etwas ab, wird beim nächsten Mal wieder alles hochgeladen
rm -f $STAND
cp -R $NEU/. $ZIEL/
cut -c43- $STAND.neu > $NEU.liste
cd $ZIEL
while IFS= read -r datei; do
  [ -f "\$datei" ] || { echo "fehlt auf dem Server: \$datei"; exit 1; }
done < $NEU.liste
# Veraltetes entfernen (api.php und Punkt-Dateien bleiben)
find . -type f ! -path './.*' ! -path './api.php' | while IFS= read -r datei; do
  grep -qxF -- "\$datei" $NEU.liste || rm -- "\$datei"
done
find . -mindepth 1 -depth -type d -empty ! -path './.*' -exec rmdir {} \;
mv $STAND.neu $STAND
rm -rf $NEU $NEU.liste
ENDE
# api.php auf das Formular-Backend zeigen lassen; die bisherige bleibt als Rückweg in $WWW/api.php.alt
if [ -d formular ]; then
  fern "cat > $WWW/api.php.neu" < .github/api.php
  fern "bash -s" <<ENDE
set -eu
if ! grep -q "formular/api.php" $ZIEL/api.php 2>/dev/null; then
  if [ -L $ZIEL/api.php ]; then echo "bisherige api.php war eine Verknuepfung"; fi
  if [ -e $ZIEL/api.php ]; then cp -P $ZIEL/api.php $WWW/api.php.alt; fi
fi
# mv ersetzt auch eine Verknuepfung selbst, ohne ihr Ziel zu veraendern
mv -f $WWW/api.php.neu $ZIEL/api.php
ENDE
fi

echo "Veröffentlicht."
