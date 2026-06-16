import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda'
import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { DynamoDBDocumentClient, QueryCommand } from '@aws-sdk/lib-dynamodb'

const ddbDoc = DynamoDBDocumentClient.from(new DynamoDBClient({}))

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    const { status, team } = event.queryStringParameters || {}

    let params: any = {
      TableName: process.env.ASSETS_TABLE,
      KeyConditionExpression: 'PK = :pk',
      ExpressionAttributeValues: {
        ':pk': 'ASSET#',
      },
    }

    if (status) {
      params = {
        TableName: process.env.ASSETS_TABLE,
        IndexName: 'ByStatusIndex',
        KeyConditionExpression: 'Status = :status',
        ExpressionAttributeValues: {
          ':status': status,
        },
      }
    } else if (team) {
      params = {
        TableName: process.env.ASSETS_TABLE,
        IndexName: 'ByTeamIndex',
        KeyConditionExpression: 'Team = :team',
        ExpressionAttributeValues: {
          ':team': team,
        },
      }
    }

    const result = await ddbDoc.send(new QueryCommand(params))

    const assets = result.Items?.map((item: any) => ({
      id: item.id,
      name: item.name,
      description: item.description,
      status: item.status,
      team: item.team,
      createdBy: item.createdBy,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      fileUrl: item.fileUrls?.[0],
      fileType: item.fileType,
      fileSize: item.fileSize,
      tags: item.tags,
      version: item.version,
    })) || []

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify(assets),
    }
  } catch (error) {
    console.error('Error getting assets:', error)
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify({ error: 'Failed to get assets' }),
    }
  }
}
