#!/usr/bin/env bash
#
# Generates IAM policy files from templates, substituting values from .env
#
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ENV_FILE="$SCRIPT_DIR/.env"

if [ ! -f "$ENV_FILE" ]; then
  echo "Error: $ENV_FILE not found" >&2
  exit 1
fi

# Source the .env file
set -a
source "$ENV_FILE"
set +a

# Check required variables
for var in AWS_ACCOUNT HOSTED_ZONE_ID; do
  if [ -z "${!var:-}" ]; then
    echo "Error: $var is not set in $ENV_FILE" >&2
    exit 1
  fi
done

# Generate policies by replacing placeholders
for template in CDK-Bootstrap.json CDK-Execution.json; do
  output="$SCRIPT_DIR/generated/${template}"
  mkdir -p "$(dirname "$output")"

  sed \
    -e "s/{{AWS_ACCOUNT}}/$AWS_ACCOUNT/g" \
    -e "s/{{HOSTED_ZONE_ID}}/$HOSTED_ZONE_ID/g" \
    "$SCRIPT_DIR/$template" > "$output"

  echo "Generated: $output"
done
