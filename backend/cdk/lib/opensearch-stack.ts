import * as cdk from 'aws-cdk-lib'
import { Construct } from 'constructs'
import * as opensearch from 'aws-cdk-lib/aws-opensearchservice'
import * as lambda from 'aws-cdk-lib/aws-lambda'
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb'
import * as iam from 'aws-cdk-lib/aws-iam'
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs'
import * as path from 'path'

export class OpenSearchStack extends Construct {
  constructor(scope: Construct, id: string, assetsTable: dynamodb.Table) {
    super(scope, id)

    const domain = new opensearch.Domain(this, 'DesignFlowSearchDomain', {
      version: opensearch.EngineVersion.OPENSEARCH_2_11,
      capacity: {
        dataNodes: 2,
        dataNodeInstanceType: 't3.medium.search',
      },
      ebs: {
        enabled: true,
        volumeSize: 10,
        volumeType: cdk.aws_ec2.EbsDeviceVolumeType.GP2,
      },
      accessPolicies: [
        new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              actions: ['es:*'],
              effect: iam.Effect.ALLOW,
              principals: [new iam.AnyPrincipal()],
              resources: ['*'],
            }),
          ],
        }),
      ],
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    })

    const syncLambda = new NodejsFunction(this, 'OpenSearchSyncLambda', {
      runtime: lambda.Runtime.NODEJS_18_X,
      entry: path.join(__dirname, '../lambda/opensearch-sync.ts'),
      handler: 'handler',
      environment: {
        OPENSEARCH_ENDPOINT: domain.domainEndpoint,
      },
      logRetention: cdk.aws_logs.RetentionDays.ONE_WEEK,
    })

    syncLambda.addToRolePolicy(
      new iam.PolicyStatement({
        actions: ['es:ESHttp*'],
        resources: [`arn:aws:es:${cdk.Stack.of(this).region}:${cdk.Stack.of(this).account}:domain/${domain.domainName}/*`],
      })
    )

    assetsTable.grantStreamRead(syncLambda)

    new cdk.CfnOutput(this, 'OpenSearchEndpoint', {
      value: domain.domainEndpoint,
    })
  }
}
