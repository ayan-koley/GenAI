import { retrieveRelevantDocuments } from "./pipeline/data-retrieval.js";
import { GoogleGenAI } from "@google/genai";


const query = "What is distributed system ?";
const response = await retrieveRelevantDocuments(query);

const SYSTEM_PROMPT =`
    You are an expert in answering user queries based on the provided context about the document. Do not answer anything beyond what is provided. 
    User documents:
    ${response.map(e => JSON.stringify({pageContent: e.pageContent, pageNumber: e.metadata.loc.pageNumber})).join("\n")}

    Response should be in the following format:
        "answer": "short and simple answer",
        "pagenumber": "page number of the docs | null
    `

    const ai = new GoogleGenAI({apiKey: 'google_api_key'});
    const interaction = await ai.interactions.create({
        model: "gemini-3-flash-preview",
        input: query,
        system_instruction: SYSTEM_PROMPT
    });

    console.log("🤖 AI Response:: ", interaction.output_text)

