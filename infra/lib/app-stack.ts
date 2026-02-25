import * as cdk from 'aws-cdk-lib';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as s3deploy from 'aws-cdk-lib/aws-s3-deployment';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigwv2 from 'aws-cdk-lib/aws-apigatewayv2';
import * as apigwv2integrations from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as acm from 'aws-cdk-lib/aws-certificatemanager';
import * as route53 from 'aws-cdk-lib/aws-route53';
import * as route53targets from 'aws-cdk-lib/aws-route53-targets';
import { Construct } from 'constructs';
import * as path from 'path';

interface AppStackProps extends cdk.StackProps {
  certificate: acm.ICertificate;
}

export class AppStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: AppStackProps) {
    super(scope, id, {
      ...props,
      crossRegionReferences: true,
    });

    // ── Configuration from environment (.env) ─────────────────────
    const domainName = process.env.DOMAIN_NAME;
    const hostedZoneId = process.env.HOSTED_ZONE_ID;
    const hostedZoneName = process.env.HOSTED_ZONE_NAME;

    if (!domainName || !hostedZoneId || !hostedZoneName) {
      throw new Error('Missing required env vars: DOMAIN_NAME, HOSTED_ZONE_ID, and HOSTED_ZONE_NAME. ' +
        'Set them in infra/.env');
    }

    // ── 1. Lambda Function (Go backend) ──────────────────────────
    const goLambda = new lambda.Function(this, 'HelloApiFunction', {
      runtime: lambda.Runtime.PROVIDED_AL2023,
      handler: 'bootstrap',
      code: lambda.Code.fromAsset(path.join(__dirname, '../../lambda'), {
        bundling: {
          image: lambda.Runtime.PROVIDED_AL2023.bundlingImage,
          command: [
            'bash', '-c', [
              'export GOCACHE=/tmp/go-cache',
              'export GOPATH=/tmp/go-path',
              'GOARCH=amd64 GOOS=linux CGO_ENABLED=0 go build -tags lambda.norpc -o /asset-output/bootstrap .',
            ].join(' && '),
          ],
        },
      }),
      architecture: lambda.Architecture.X86_64,
      memorySize: 128,
      timeout: cdk.Duration.seconds(10),
    });

    // ── 2. HTTP API (API Gateway v2) ─────────────────────────────
    const httpApi = new apigwv2.HttpApi(this, 'HelloHttpApi', {
      apiName: 'hello-api',
    });

    httpApi.addRoutes({
      path: '/api/hello',
      methods: [apigwv2.HttpMethod.GET],
      integration: new apigwv2integrations.HttpLambdaIntegration(
        'HelloLambdaIntegration',
        goLambda,
      ),
    });

    // ── 3. S3 Bucket (private — accessed only via CloudFront) ────
    const websiteBucket = new s3.Bucket(this, 'WebsiteBucket', {
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    // ── 4. Look up existing Route 53 hosted zone ─────────────────
    const hostedZone = route53.HostedZone.fromHostedZoneAttributes(this, 'HostedZone', {
      hostedZoneId,
      zoneName: hostedZoneName,
    });

    // ── 5. CloudFront Distribution ───────────────────────────────
    // Certificate comes from the CertificateStack in us-east-1
    const distribution = new cloudfront.Distribution(this, 'SiteDistribution', {
      domainNames: [domainName],
      certificate: props.certificate,
      defaultRootObject: 'index.html',
      defaultBehavior: {
        origin: origins.S3BucketOrigin.withOriginAccessControl(websiteBucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        cachePolicy: new cloudfront.CachePolicy(this, 'ShortCachePolicy', {
          defaultTtl: cdk.Duration.minutes(5),
          maxTtl: cdk.Duration.minutes(30),
          minTtl: cdk.Duration.seconds(0),
        }),
      },
      additionalBehaviors: {
        '/api/*': {
          origin: new origins.HttpOrigin(
            `${httpApi.httpApiId}.execute-api.${this.region}.amazonaws.com`,
          ),
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.HTTPS_ONLY,
          allowedMethods: cloudfront.AllowedMethods.ALLOW_ALL,
          cachePolicy: cloudfront.CachePolicy.CACHING_DISABLED,
          originRequestPolicy: cloudfront.OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER,
        },
      },
      errorResponses: [
        {
          httpStatus: 403,
          responseHttpStatus: 200,
          responsePagePath: '/index.html',
        },
        {
          httpStatus: 404,
          responseHttpStatus: 200,
          responsePagePath: '/index.html',
        },
      ],
    });

    // ── 6. Route 53 alias record → CloudFront ───────────────────
    new route53.ARecord(this, 'SiteAliasRecord', {
      zone: hostedZone,
      recordName: domainName,
      target: route53.RecordTarget.fromAlias(
        new route53targets.CloudFrontTarget(distribution),
      ),
    });

    // ── 7. Deploy React build output to S3 ───────────────────────
    new s3deploy.BucketDeployment(this, 'DeployWebsite', {
      sources: [s3deploy.Source.asset(path.join(__dirname, '../../build'))],
      destinationBucket: websiteBucket,
      distribution,
      distributionPaths: ['/*'],
    });

    // ── 8. Outputs ───────────────────────────────────────────────
    new cdk.CfnOutput(this, 'SiteUrl', {
      value: `https://${domainName}`,
      description: 'Website URL',
    });

    new cdk.CfnOutput(this, 'DistributionDomainName', {
      value: distribution.distributionDomainName,
      description: 'CloudFront distribution domain name',
    });
  }
}
