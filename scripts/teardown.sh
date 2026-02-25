#!/usr/bin/env bash
#
# Removes all AWS resources created by the CDK deployment.
# Your local code is not affected.
#
# Usage:
#   ./scripts/teardown.sh
#
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
INFRA_DIR="$(cd "$SCRIPT_DIR/../infra" && pwd)"
ENV_FILE="$INFRA_DIR/.env"

red()   { echo -e "\033[0;31m$1\033[0m"; }
green() { echo -e "\033[0;32m$1\033[0m"; }
blue()  { echo -e "\033[0;34m$1\033[0m"; }

if [ ! -f "$ENV_FILE" ]; then
  echo "Error: infra/.env not found." >&2
  exit 1
fi

# Load .env so CDK can read the config
set -a
source "$ENV_FILE"
set +a

echo ""
red "WARNING: This will delete ALL AWS resources created by this project."
echo ""
echo "The following will be removed:"
echo "  - S3 bucket and all files in it"
echo "  - Lambda function"
echo "  - API Gateway"
echo "  - CloudFront distribution"
echo "  - ACM certificate"
echo "  - Route 53 DNS record"
echo ""
echo "Your local code will NOT be affected."
echo ""
read -p "Are you sure? (y/N) " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
  echo "Cancelled."
  exit 0
fi

blue "===> Destroying AWS resources..."
echo ""

cd "$INFRA_DIR"
npx cdk destroy --all --force

echo ""
green "All AWS resources have been removed."
echo "Your local code is unchanged — you can deploy again at any time."
