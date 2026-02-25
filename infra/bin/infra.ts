#!/usr/bin/env node
import 'dotenv/config';
import * as cdk from 'aws-cdk-lib';
import { CertificateStack } from '../lib/certificate-stack';
import { AppStack } from '../lib/app-stack';

const account = process.env.AWS_ACCOUNT;
const region = process.env.AWS_REGION;

const app = new cdk.App();

// Certificate must be in us-east-1 for CloudFront
const certStack = new CertificateStack(app, 'TwoTierAppCertStack', {
  env: { account, region: 'us-east-1' },
});

// Everything else deploys to the configured region
new AppStack(app, 'TwoTierAppStack', {
  env: { account, region },
  certificate: certStack.certificate,
});
