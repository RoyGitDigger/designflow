import * as cdk from 'aws-cdk-lib'
import { Construct } from 'constructs'
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb'
import * as s3 from 'aws-cdk-lib/aws-s3'
import * as lambda from 'aws-cdk-lib/aws-lambda'
import * as apigateway from 'aws-cdk-lib/aws-apigateway'
import * as stepfunctions from 'aws-cdk-lib/aws-stepfunctions'
import * as stepfunctionsTasks from 'aws-cdk-lib/aws-stepfunctions-tasks'
import * as sns from 'aws-cdk-lib/aws-sns'
import * as sqs from 'aws-cdk-lib/aws-sqs'
import * as opensearch from 'aws-cdk-lib/aws-opensearchservice'
import * as logs from 'aws-cdk-lib/aws-logs'
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs'
import * as path from 'path'

export class DesignFlowStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props)

    const assetsTable = new dynamodb.Table(this, 'AssetsTable', {
      partitionKey: { name: 'PK', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'SK', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      pointInTimeRecovery: true,
      stream: dynamodb.StreamViewType.NEW_IMAGE,
    })

    assetsTable.addGlobalSecondaryIndex({
      indexName: 'ByTeamIndex',
      partitionKey: { name: 'Team', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'CreatedAt', type: dynamodb.AttributeType.STRING },
    })

    assetsTable.addGlobalSecondaryIndex({
      indexName: 'ByStatusIndex',
      partitionKey: { name: 'Status', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'CreatedAt', type: dynamodb.AttributeType.STRING },
    })

    const commentsTable = new dynamodb.Table(this, 'CommentsTable', {
      partitionKey: { name: 'PK', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'SK', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      pointInTimeRecovery: true,
    })

    const assetBucket = new s3.Bucket(this, 'AssetBucket', {
      versioned: true,
      lifecycleRules: [
        {
          id: 'ArchiveRule',
          enabled: true,
          transitions: [
            {
              storageClass: s3.StorageClass.GLACIER,
              transitionAfter: cdk.Duration.days(90),
            },
          ],
        },
      ],
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    })

    const uploadLambda = new NodejsFunction(this, 'UploadAssetLambda', {
      runtime: lambda.Runtime.NODEJS_18_X,
      entry: path.join(__dirname, '../lambda/upload-asset.ts'),
      handler: 'handler',
      environment: {
        ASSETS_TABLE: assetsTable.tableName,
        ASSET_BUCKET: assetBucket.bucketName,
      },
      logRetention: logs.RetentionDays.ONE_WEEK,
    })

    assetsTable.grantReadWriteData(uploadLambda)
    assetBucket.grantPut(uploadLambda)

    const getAssetsLambda = new NodejsFunction(this, 'GetAssetsLambda', {
      runtime: lambda.Runtime.NODEJS_18_X,
      entry: path.join(__dirname, '../lambda/get-assets.ts'),
      handler: 'handler',
      environment: {
        ASSETS_TABLE: assetsTable.tableName,
      },
      logRetention: logs.RetentionDays.ONE_WEEK,
    })

    assetsTable.grantReadData(getAssetsLambda)

    const getAssetLambda = new NodejsFunction(this, 'GetAssetLambda', {
      runtime: lambda.Runtime.NODEJS_18_X,
      entry: path.join(__dirname, '../lambda/get-asset.ts'),
      handler: 'handler',
      environment: {
        ASSETS_TABLE: assetsTable.tableName,
      },
      logRetention: logs.RetentionDays.ONE_WEEK,
    })

    assetsTable.grantReadData(getAssetLambda)

    const updateStatusLambda = new NodejsFunction(this, 'UpdateStatusLambda', {
      runtime: lambda.Runtime.NODEJS_18_X,
      entry: path.join(__dirname, '../lambda/update-status.ts'),
      handler: 'handler',
      environment: {
        ASSETS_TABLE: assetsTable.tableName,
        STATE_MACHINE_ARN: '',
      },
      logRetention: logs.RetentionDays.ONE_WEEK,
    })

    assetsTable.grantReadWriteData(updateStatusLambda)

    const notifyLambda = new NodejsFunction(this, 'NotifyLambda', {
      runtime: lambda.Runtime.NODEJS_18_X,
      entry: path.join(__dirname, '../lambda/notify.ts'),
      handler: 'handler',
      environment: {
        TOPIC_ARN: '',
      },
      logRetention: logs.RetentionDays.ONE_WEEK,
    })

    const workflowDefinition = stepfunctions.Chain.start(
      new stepfunctionsTasks.LambdaInvoke(this, 'UpdateStatus', {
        lambdaFunction: updateStatusLambda,
        outputPath: '$.Payload',
      })
    ).next(
      new stepfunctionsTasks.LambdaInvoke(this, 'SendNotification', {
        lambdaFunction: notifyLambda,
        outputPath: '$.Payload',
      })
    )

    const stateMachine = new stepfunctions.StateMachine(this, 'WorkflowStateMachine', {
      definition: workflowDefinition,
      stateMachineType: stepfunctions.StateMachineType.STANDARD,
    })

    updateStatusLambda.addEnvironment('STATE_MACHINE_ARN', stateMachine.stateMachineArn)

    const notificationTopic = new sns.Topic(this, 'NotificationTopic', {
      displayName: 'DesignFlowNotifications',
    })

    const notificationQueue = new sqs.Queue(this, 'NotificationQueue', {
      visibilityTimeout: cdk.Duration.seconds(300),
      deadLetterQueue: {
        queue: new sqs.Queue(this, 'NotificationDLQ', {
          queueName: 'NotificationDLQ',
        }),
        maxReceiveCount: 3,
      },
    })

    notificationTopic.addSubscription(new sns.Subscriptions.SqsSubscription(notificationQueue))

    const processNotificationLambda = new NodejsFunction(this, 'ProcessNotificationLambda', {
      runtime: lambda.Runtime.NODEJS_18_X,
      entry: path.join(__dirname, '../lambda/process-notification.ts'),
      handler: 'handler',
      logRetention: logs.RetentionDays.ONE_WEEK,
    })

    notificationQueue.grantConsumeMessages(processNotificationLambda)

    notifyLambda.addEnvironment('TOPIC_ARN', notificationTopic.topicArn)
    notificationTopic.grantPublish(notifyLambda)

    const api = new apigateway.RestApi(this, 'DesignFlowAPI', {
      restApiName: 'DesignFlow API',
      description: 'API for DesignFlow asset management',
      deployOptions: {
        stageName: 'prod',
        throttlingBurstLimit: 100,
        throttlingRateLimit: 50,
      },
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ['Content-Type', 'X-Amz-Date', 'Authorization', 'X-Api-Key'],
      },
    })

    const assetsResource = api.root.addResource('assets')
    assetsResource.addMethod('GET', new apigateway.LambdaIntegration(getAssetsLambda))
    assetsResource.addMethod('POST', new apigateway.LambdaIntegration(uploadLambda))

    const assetResource = assetsResource.addResource('{assetId}')
    assetResource.addMethod('GET', new apigateway.LambdaIntegration(getAssetLambda))
    assetResource.addMethod('PATCH', new apigateway.LambdaIntegration(updateStatusLambda))

    const uploadResource = assetsResource.addResource('upload')
    uploadResource.addMethod('POST', new apigateway.LambdaIntegration(uploadLambda))

    new cdk.CfnOutput(this, 'ApiEndpoint', {
      value: api.url,
    })

    new cdk.CfnOutput(this, 'AssetsTableName', {
      value: assetsTable.tableName,
    })

    new cdk.CfnOutput(this, 'AssetBucketName', {
      value: assetBucket.bucketName,
    })

    new OpenSearchStack(this, 'OpenSearchStack', assetsTable)
  }
}
