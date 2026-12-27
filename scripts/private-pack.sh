#!/bin/bash
# Move the private files (API keys, sign-ins, the owner's voice) from ~/.faceless-shorts to another computer.
# They never go through git: this makes one passphrase-encrypted file to carry by hand (USB, AirDrop).
#   bash scripts/private-pack.sh                  keys (stock footage, Hugging Face, Cuelinks) + the to-do list
#   bash scripts/private-pack.sh --channels       also YouTube/Meta/blog sign-ins: whoever has them can upload,
#                                                 reply and delete as the channels; give them only to someone you trust
#   bash scripts/private-pack.sh --voice          also the owner's cloned voice (voices/owner, ~1 GB)
#   bash scripts/private-pack.sh --unpack FILE    on the new computer
set -eu
FH="${FACELESS_HOME:-$HOME/.faceless-shorts}"
if [ "${1:-}" = "--unpack" ]; then
  [ -f "${2:-}" ] || { echo "usage: --unpack <file.enc>"; exit 1; }
  mkdir -p "$FH"; openssl enc -d -aes-256-cbc -pbkdf2 -in "$2" | tar -xzf - -C "$FH"
  chmod 600 "$FH"/*.key "$FH"/*token* "$FH"/*.json 2>/dev/null || true   # no-op on Windows
  echo "unpacked into $FH"; exit 0
fi
files="pixabay.key sketchfab.key hf.token cuelinks.key jobs/pending-checks.md"   # the routines are in git (channel/routines.json)
for a in "$@"; do case "$a" in
  --channels) files="$files youtube-client.json youtube-token.json youtube-token-hi.json youtube-token-mirror.json meta.json blog-token.json" ;;
  --voice) files="$files voices/owner" ;;
  *) echo "unknown option $a"; exit 1 ;;
esac; done
have=""; for f in $files; do [ -e "$FH/$f" ] && have="$have $f"; done
out="$HOME/Desktop/faceless-private-$(date +%Y%m%d).tar.gz.enc"
echo "packing:$have"
tar -czf - -C "$FH" $have | openssl enc -aes-256-cbc -pbkdf2 -salt -out "$out"
echo "made $out (tell the passphrase in person, not in the same message as the file)"
