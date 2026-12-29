#!/usr/bin/env bash
set -euo pipefail

# Splits MobileUIStudioUITests into two exact complements so every test method
# runs in exactly one half, including methods added in other branches.
#
# Usage:
#   split-studio-ui-tests.sh --list <swift-file>
#   split-studio-ui-tests.sh --count <swift-file>
#   split-studio-ui-tests.sh --flags <1|2> <swift-file>

TARGET="MobileUIStudioUITests"
CLASS="MobileUIStudioUITests"

usage() {
  echo "Usage: $0 (--list <file> | --count <file> | --flags <1|2> <file>)" >&2
  exit 2
}

[[ $# -ge 2 ]] || usage
MODE="$1"
shift

case "$MODE" in
  --list|--count)
    [[ $# -eq 1 ]] || usage
    SWIFT_FILE="$1"
    ;;
  --flags)
    [[ $# -eq 2 ]] || usage
    HALF="$1"
    SWIFT_FILE="$2"
    if [[ "$HALF" != "1" && "$HALF" != "2" ]]; then
      echo "ERROR: half must be 1 or 2, got '$HALF'" >&2
      exit 2
    fi
    ;;
  *)
    usage
    ;;
esac

if [[ ! -f "$SWIFT_FILE" ]]; then
  echo "ERROR: UI test file not found: $SWIFT_FILE" >&2
  exit 1
fi

METHODS=()
while IFS= read -r method; do
  [[ -n "$method" ]] && METHODS+=("$method")
done < <(
  grep -E '^[[:space:]]*(public[[:space:]]+|internal[[:space:]]+)?func[[:space:]]+test[A-Za-z0-9_]*[[:space:]]*\([[:space:]]*\)' "$SWIFT_FILE" \
    | sed -E 's/^[[:space:]]*(public[[:space:]]+|internal[[:space:]]+)?func[[:space:]]+(test[A-Za-z0-9_]*).*/\2/'
)

if [[ ${#METHODS[@]} -eq 0 ]]; then
  echo "ERROR: no XCTest methods found in $SWIFT_FILE" >&2
  exit 1
fi

if [[ "$MODE" == "--list" ]]; then
  printf '%s\n' "${METHODS[@]}"
  exit 0
fi

if [[ "$MODE" == "--count" ]]; then
  echo "${#METHODS[@]}"
  exit 0
fi

# Take every second method (0-based indices 0, 2, 4, ...) as the split set.
# Half 1 runs only those methods; half 2 runs the full target minus those exact
# methods, so half 1 and half 2 are guaranteed complements.
FIRST_HALF=()
for ((i = 0; i < ${#METHODS[@]}; i += 2)); do
  FIRST_HALF+=("${METHODS[$i]}")
done

if [[ ${#FIRST_HALF[@]} -eq 0 ]]; then
  echo "ERROR: split set is empty for $SWIFT_FILE" >&2
  exit 1
fi

if [[ "$HALF" == "1" ]]; then
  for method in "${FIRST_HALF[@]}"; do
    echo "-only-testing:${TARGET}/${CLASS}/${method}"
  done
else
  echo "-only-testing:${TARGET}"
  for method in "${FIRST_HALF[@]}"; do
    echo "-skip-testing:${TARGET}/${CLASS}/${method}"
  done
fi
