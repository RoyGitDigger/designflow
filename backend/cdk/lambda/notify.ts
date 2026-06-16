import { EventBridgeEvent } from 'aws-lambda'
import { SNSClient, PublishCommand } from '@aws-sdk/client-sns'

const sns = new SNSClient({})

export const handler = async (event: EventBridgeEvent<string, any>): Promise<any> => {
  try {
    const { assetId, status, asset } = event.detail

    const message = {
      type: 'status_change',
      assetId,
      assetName: asset?.name,
      status,
      timestamp: new Date().toISOString(),
    }

    await sns.send(new PublishCommand({
      TopicArn: process.env.TOPIC_ARN,
      Message: JSON.stringify(message),
      Subject: `Asset Status Changed: ${asset?.name}`,
    }))

    return { statusCode: 200, body: JSON.stringify({ success: true }) }
  } catch (error) {
    console.error('Error sending notification:', error)
    throw error
  }
}
