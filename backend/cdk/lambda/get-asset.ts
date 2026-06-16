import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda'
import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { DynamoDBDocumentClient, GetCommand } from '@aws-sdk/lib-dynamodb'

const ddbDoc = DynamoDBDocumentClient.from(new DynamoDBClient({}))

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    const { assetId } = event.pathParameters || {}

    if (!assetId) {
      return {
        statusCode: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
        body: JSON.stringify({ error: 'Asset ID is required' }),
      }
    }

    const result = await ddbDoc.send(new GetCommand({
      TableName: process.env.ASSETS_TABLE,
      Key: {
        PK: `ASSET#${assetId}`,
        SK: 'METADATA',
      },
    }))

    if (!result.Item) {
      return {
        statusCode: 404,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
        body: JSON.stringify({ error: 'Asset not found' }),
      }
    }

    const asset = {
      id: result.Item.id,
      name: result.Item.name,
      description: result.Item.description,
      status: result.Item.status,
      team: result.Item.team,
      createdBy: result.Item.createdBy,
      createdAt: result.Item.createdAt,
      updatedAt: result.Item.updatedAt,
      fileUrls: result.Item.fileUrls,
      fileType: result.Item.fileType,
      fileSize: result.Item.fileSize,
      tags: result.Item.tags,
      version: result.Item.version,
    }

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify(asset),
    }
  } catch (error) {
    console.error('Error getting asset:', error)
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify({ error: 'Failed to get asset' }),
    }
  }
}
