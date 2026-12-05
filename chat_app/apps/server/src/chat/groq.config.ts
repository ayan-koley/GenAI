import 'dotenv/config';
export const groqConfig = {
    groq_api_key: process.env.GROQ_API_KEY as string,
    groq_model: process.env.GROQ_MODE as string,
}