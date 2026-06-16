import { SQSEvent } from 'aws-lambda'

export const handler = async (event: SQSEvent): Promise<any> => {
  try {
    for (const record of event.Records) {
      const message = JSON.parse(record.body)
      console.log('Processing notification:', message)

      // Here you would implement WebSocket push or other notification delivery
      // For now, we'll just log the notification
    }

    return {
      statusCode: 200,
      body: JSON.stringify({ processed: event.Records.length }),
    }
  } catch (error) {
    console.error('Error processing notification:', error)
    throw error
  }
}
