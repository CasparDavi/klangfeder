#!/bin/zsh
# Bilder einer Sprache auf einem zweiten Mac aufnehmen (16.12.2026: MacBook M4 neben dem iMac). Auf dem zweiten Rechner
# auszuführen, alles unter W (Vorgabe ~/klangfeder-wb): W/node (tragbares Node), W/KlangFeder (Programm, daten, stimmen),
# W/releases/werkzeug, W/aufnahme/texte. Kein ImageMagick nötig: geschnitten und mit Leiste versehen wird danach am iMac
# (alle.mjs --nachtragen=<ordner>). Der KlangTresor kommt per Tunnel vom iMac (ssh -R 8788:127.0.0.1:8788).
# Nicht hier, weil Schlüssel, Anmeldungen oder Rechnerausstattung im Bild stehen: ki kiverkehr handlung lektorat dienste eigene sunohistorie sunobestellen sunokonto
#   L=en PORT=8794 zsh zweitrechner.sh
set -u
W=${W:-$HOME/klangfeder-wb}; L=${L:?L=en|ru}; PORT=${PORT:?PORT}; T=$W/aufnahme/texte; A=$W/aufnahme-$L
export PATH=$W/node/bin:$PATH
mkdir -p $A/ablage; ln -sfn $W/KlangFeder/daten $A/ablage/daten; ln -sfn $W/KlangFeder/stimmen $A/ablage/stimmen; echo '{"mitTresor":true}' > $A/ablage/einstellungen.json
cd $W/KlangFeder; KLANGFEDER_PORT=$PORT KLANGFEDER_ABLAGE=$A/ablage node --experimental-sqlite server.mjs > $A/server.log 2>&1 &
SRV=$!; trap "kill $SRV 2>/dev/null" EXIT
for i in $(seq 60); do curl -s -m 2 -o /dev/null http://127.0.0.1:$PORT/ && break; sleep 1; done
BILDER=${BILDER:-"titel schreiben klangketten fluss reimschema reimsuche ersatz luecke klangfarbe klangfarbe-aus lautschrift lautschrift-zu stammreim anlaut anlaut-aus gebunden zaehlen regie hoerquiz hoerquiz-zu flk-gedicht flk-zunge flk-singbar flk-aus verhoerer gramm laenge vergleich webchat entwurf ki-ende durchsicht hoeren flusskontrolle ablauf ablauf-aus aufbaubalken liedtext genrekarte vorbilder genre-zu uebergabe textalignierung textalignierung-aus stimmeichen mcp"}
cd $W/releases
URL=http://127.0.0.1:$PORT/ SPR=$L DPR=2 LEISTE_SPAETER=1 \
  TEXT_DE="$T/erlkoenig.txt" TEXT_EN="$T/erlking-en-strophen.txt" TEXT_RU="$T/erlkoenig-ru.txt" \
  PROBE_DE="$T/panther.txt" PROBE_EN="$T/raven.txt" PROBE_RU="$T/poslushajte.txt" \
  FLK_GEDICHT="$T/flk-gedicht-$L.txt" FLK_ZUNGE="$T/flk-zunge-$L.txt" FLK_SINGBAR="$T/flk-singbar-$L.txt" \
  node werkzeug/aufnahme/alle.mjs ${=BILDER} --ziel=$A/bilder
echo "fertig $L: $(ls $A/bilder | wc -l) Dateien"
