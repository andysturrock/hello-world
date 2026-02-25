#!/usr/bin/env bash
#
# Builds the frontend and deploys the entire app to AWS.
#
# Prerequisites:
#   - AWS CLI configured (run: aws configure)
#   - Docker Desktop running
#   - infra/.env file created with your AWS config
#
# Usage:
#   ./scripts/deploy.sh
#
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
INFRA_DIR="$PROJECT_DIR/infra"
ENV_FILE="$INFRA_DIR/.env"

# ---------- Helpers ----------

red()   { echo -e "\033[0;31m$1\033[0m"; }
green() { echo -e "\033[0;32m$1\033[0m"; }
blue()  { echo -e "\033[0;34m$1\033[0m"; }

step() {
  echo ""
  blue "===> $1"
  echo ""
}

fail() {
  red "Error: $1"
  exit 1
}

# ---------- Pre-flight checks ----------

step "Checking prerequisites..."

# Check .env exists
if [ ! -f "$ENV_FILE" ]; then
  fail "infra/.env not found. See docs/deploying-to-aws.md Step 5 for how to create it."
fi

# Load .env
set -a
source "$ENV_FILE"
set +a

# Check required variables
for var in AWS_ACCOUNT AWS_REGION DOMAIN_NAME HOSTED_ZONE_NAME HOSTED_ZONE_ID; do
  if [ -z "${!var:-}" ]; then
    fail "$var is not set in infra/.env"
  fi
done

# Check AWS CLI
if ! command -v aws &> /dev/null; then
  fail "AWS CLI is not installed. Download it from https://aws.amazon.com/cli/"
fi

# Check AWS credentials
if ! aws sts get-caller-identity &> /dev/null; then
  fail "AWS credentials are not configured. Run: aws configure"
fi

# Check Node.js
if ! command -v node &> /dev/null; then
  fail "Node.js is not installed. Download it from https://nodejs.org/"
fi

# Check Docker
if ! command -v docker &> /dev/null; then
  fail "Docker is not installed. Download it from https://www.docker.com/products/docker-desktop/"
fi

if ! docker info &> /dev/null; then
  fail "Docker is not running. Please start Docker Desktop and try again."
fi

green "All prerequisites OK."

# ---------- Install dependencies ----------

step "Installing frontend dependencies..."
cd "$PROJECT_DIR"
npm install

step "Installing CDK dependencies..."
cd "$INFRA_DIR"
npm install

# ---------- Build frontend ----------

step "Building the frontend..."
cd "$PROJECT_DIR"
REACT_APP_API_URL= npm run build

# ---------- Bootstrap CDK (if needed) ----------

step "Bootstrapping CDK (if needed)..."
cd "$INFRA_DIR"

# Bootstrap us-east-1 (required for CloudFront certificate)
if ! aws cloudformation describe-stacks --stack-name CDKToolkit --region us-east-1 &> /dev/null; then
  echo "Bootstrapping us-east-1..."
  npx cdk bootstrap "aws://$AWS_ACCOUNT/us-east-1"
else
  echo "us-east-1 already bootstrapped."
fi

# Bootstrap the app region
if ! aws cloudformation describe-stacks --stack-name CDKToolkit --region "$AWS_REGION" &> /dev/null; then
  echo "Bootstrapping $AWS_REGION..."
  npx cdk bootstrap "aws://$AWS_ACCOUNT/$AWS_REGION"
else
  echo "$AWS_REGION already bootstrapped."
fi

# ---------- Deploy ----------

step "Deploying to AWS (this may take 5-15 minutes)..."
cd "$INFRA_DIR"
npx cdk deploy --all --require-approval never

echo ""
green "Deployment complete!"
echo ""
echo "Your app should be available at: https://$DOMAIN_NAME"
echo ""
echo "Note: It may take a few minutes for CloudFront to finish setting up."
echo "If the site doesn't load immediately, wait a minute and try again."
