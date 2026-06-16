import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda'
import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { DynamoDBDocumentClient, UpdateCommand } from '@aws-sdk/lib-dynamodb'
import { SFNClient, StartExecutionCommand } from '@aws-sdk/client-sfn'

const ddbDoc = DynamoDBDocumentClient.from(new DynamoDBClient({}))
const sfn = new SFNClient({})

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    const { assetId } = event.pathParameters || {}
    const { status } = JSON.parse(event.body || '{}')

    if (!assetId || !status) {
      return {
        statusCode: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
        body: JSON.stringify({ error: 'Asset ID and status are required' }),
      }
    }

    const validStatuses = ['draft', 'in_review', 'approved', 'rejected', 'archived']
    if (!validStatuses.includes(status)) {
      return {
        statusCode: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
        body: JSON.stringify({ error: 'Invalid status' }),
      }
    }

    const result = await ddbDoc.send(new UpdateCommand({
      TableName: process.env.ASSETS_TABLE,
      Key: {
        PK: `ASSET#${assetId}`,
        SK: 'METADATA',
      },
      UpdateExpression: 'SET #status = :status, #updatedAt = :updatedAt, #Status = :status',
      ExpressionAttributeNames: {
        '#status': 'status',
        '#updatedAt': 'updatedAt',
        '#Status': 'Status',
      },
      ExpressionAttributeValues: {
        ':status': status,
        ':updatedAt': new Date().toISOString(),
      },
      ReturnValues: 'ALL_NEW',
    }))

    await sfn.send(new StartExecutionCommand({
      stateMachineArn: process.env.STATE_MACHINE_ARN,
      input: JSON.stringify({
        assetId,
        status,
        asset: result.Attributes,
      }),
    }))

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify({
        id: assetId,
        status,
        updatedAt: new Date().toISOString(),
      }),
    }
  } catch (error) {
    console.error('Error updating status:', error)
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify({ error: 'Failed to update status' }),
    }
  }
}
