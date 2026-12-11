import Groq from 'groq-sdk'
import { z } from 'zod'
const queryQuestion = z.object({
    questions: z.array(z.string()).nonempty("Questions array cannot be empty")
}) 

export async function generateQuery(query: string, prompt: string): Promise<string[]> {
    const groq = new Groq({ apiKey: process.env.MINI_MODEL_API_KEY!});

    const response = await groq.chat.completions.create({
        model: "openai/gpt-oss-20b",
        messages: [
            {
                role: 'user',
                content: query
            },
            {
                role: 'system',
                content: prompt
            }
        ],
        response_format: {
            type: 'json_schema',
            json_schema: {
                name: "multi_query_questions",
                schema: z.toJSONSchema(queryQuestion)
            }
        }
    })

    return queryQuestion.parse((response.choices[0]?.message.content)).questions;

}