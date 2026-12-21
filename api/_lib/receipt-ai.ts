import { env } from './env.js'

export type ReceiptExtraction = {
  vendor: string
  amountNgn: number
  receiptDate: string
  category: string
  notes: string
  ocrConfidence: number
  extractionMethod: 'ai' | 'manual'
  rawResponse?: unknown
}

export async function extractReceiptDetails(params: {
  imageBase64?: string
  mimeType?: string
  filename?: string
  hintText?: string
}): Promise<ReceiptExtraction> {
  const today = new Date().toISOString().slice(0, 10)
  const gatewayToken = env.aiGatewayApiKey || env.vercelOidcToken

  if (!gatewayToken || !params.imageBase64) {
    return {
      vendor: '',
      amountNgn: 0,
      receiptDate: today,
      category: 'General',
      notes: gatewayToken
        ? 'No image provided; enter details manually.'
        : 'AI_GATEWAY_API_KEY not configured — enter receipt details manually or configure Vercel AI Gateway.',
      ocrConfidence: 0,
      extractionMethod: 'manual',
    }
  }

  const dataUrl = params.imageBase64.startsWith('data:')
    ? params.imageBase64
    : `data:${params.mimeType ?? 'image/jpeg'};base64,${params.imageBase64}`

  try {
    const response = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${gatewayToken}`,
      },
      body: JSON.stringify({
        model: env.aiGatewayModel,
        temperature: 0.1,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'You extract structured expense data from Nigerian receipts (fuel stations, supermarkets, utilities, campus vendors). Return strict JSON with keys: vendor (string), amountNgn (integer in Nigerian Naira), receiptDate (YYYY-MM-DD), category (one of: Generator fuel, Solar / Power, Transport, Utilities, Bulk food, Rent, Campus / Class, General), notes (short summary of items/litres/quantities), confidence (number 0..1).',
          },
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: params.hintText
                  ? `Extract receipt details. Hint: ${params.hintText}`
                  : 'Extract the vendor, total amount in NGN, date, category, and short notes from this receipt.',
              },
              {
                type: 'image_url',
                image_url: { url: dataUrl },
              },
            ],
          },
        ],
      }),
    })

    if (!response.ok) {
      throw new Error(`AI Gateway returned ${response.status}`)
    }

    const json = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>
    }
    const content = json.choices?.[0]?.message?.content ?? '{}'
    const parsed = JSON.parse(content) as Partial<{
      vendor: string
      amountNgn: number
      receiptDate: string
      category: string
      notes: string
      confidence: number
    }>

    return {
      vendor: typeof parsed.vendor === 'string' ? parsed.vendor : '',
      amountNgn:
        typeof parsed.amountNgn === 'number' && Number.isFinite(parsed.amountNgn)
          ? Math.max(0, Math.round(parsed.amountNgn))
          : 0,
      receiptDate:
        typeof parsed.receiptDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.receiptDate)
          ? parsed.receiptDate
          : today,
      category: typeof parsed.category === 'string' ? parsed.category : 'General',
      notes: typeof parsed.notes === 'string' ? parsed.notes : '',
      ocrConfidence:
        typeof parsed.confidence === 'number'
          ? Math.min(1, Math.max(0, parsed.confidence))
          : 0.85,
      extractionMethod: 'ai',
      rawResponse: parsed,
    }
  } catch (err) {
    return {
      vendor: '',
      amountNgn: 0,
      receiptDate: today,
      category: 'General',
      notes: `AI extraction failed (${err instanceof Error ? err.message : 'unknown error'}). Please enter details manually.`,
      ocrConfidence: 0,
      extractionMethod: 'manual',
    }
  }
}
