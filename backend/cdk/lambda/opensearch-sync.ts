import { DynamoDBStreamEvent } from 'aws-lambda'
import { DynamoDB } from '@aws-sdk/client-dynamodb'
import { DynamoDBDocument } from '@aws-sdk/lib-dynamodb'

const ddb = DynamoDBDocument.from(new DynamoDB({}))

export const handler = async (event: DynamoDBStreamEvent): Promise<any> => {
  for (const record of event.Records) {
    if (record.eventName === 'INSERT' || record.eventName === 'MODIFY') {
      const newImage = record.dynamodb?.NewImage
      if (!newImage) continue

      const asset = {
        id: newImage.id?.S,
        name: newImage.name?.S,
        description: newImage.description?.S,
        status: newImage.status?.S,
        team: newImage.team?.S,
        tags: newImage.tags?.L?.map((t: any) => t.S),
        createdAt: newImage.createdAt?.S,
        updatedAt: newImage.updatedAt?.S,
      }

      console.log('Syncing to OpenSearch:', asset)

      // OpenSearch indexing logic would go here
      // For now, we'll just log the sync operation
    }
  }

  return { status: 'ok' }
}
