import Groq from 'groq-sdk'
import { z } from 'zod'
const queryQuestion = z.object({
    questions: z.array(z.string()).nonempty("Questions array cannot be empty")
}) 

export async function generateQuery(query: string, prompt: string): Promise<string[]> {
    if (!query.trim()) {
        throw new Error('Query cannot be empty.');
    }
    if (!prompt.trim()) {
        throw new Error('Query generation prompt cannot be empty.');
    }

    const apiKey = process.env.MINI_MODEL_API_KEY;
    if (!apiKey) {
        throw new Error('MINI_MODEL_API_KEY is not defined in the environment variables.');
    }

    const groq = new Groq({ apiKey });
    const response = await groq.chat.completions.create({
        model: "openai/gpt-oss-20b",
        messages: [
            {
                role: 'system',
                content: prompt
            },
            {
                role: 'user',
                content: query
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

    const content = response.choices[0]?.message.content;
    if (!content) {
        throw new Error('The query generator returned an empty response.');
    }

    return queryQuestion.parse(JSON.parse(content)).questions;
}