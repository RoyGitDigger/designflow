import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda'
import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb'
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'
import { v4 as uuidv4 } from 'uuid'

const ddbDoc = DynamoDBDocumentClient.from(new DynamoDBClient({}))
const s3 = new S3Client({})

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    const body = JSON.parse(event.body || '{}')
    const { name, description, team, tags, files } = body

    const assetId = uuidv4()
    const createdAt = new Date().toISOString()

    const fileUrls: string[] = []

    for (const file of files || []) {
      const fileName = `${assetId}/${file.name}`
      const buffer = Buffer.from(file.data, 'base64')

      await s3.send(new PutObjectCommand({
        Bucket: process.env.ASSET_BUCKET,
        Key: fileName,
        Body: buffer,
        ContentType: file.type,
      }))

      fileUrls.push(`s3://${process.env.ASSET_BUCKET}/${fileName}`)
    }

    await ddbDoc.send(new PutCommand({
      TableName: process.env.ASSETS_TABLE,
      Item: {
        PK: `ASSET#${assetId}`,
        SK: `METADATA`,
        id: assetId,
        name,
        description,
        team,
        tags: tags || [],
        status: 'draft',
        createdBy: 'user-id',
        createdAt,
        updatedAt: createdAt,
        fileUrls,
        version: 1,
        Team: team,
        Status: 'draft',
        CreatedAt: createdAt,
      },
    }))

    return {
      statusCode: 201,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify({
        id: assetId,
        name,
        description,
        team,
        status: 'draft',
        createdAt,
      }),
    }
  } catch (error) {
    console.error('Error uploading asset:', error)
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify({ error: 'Failed to upload asset' }),
    }
  }
}
