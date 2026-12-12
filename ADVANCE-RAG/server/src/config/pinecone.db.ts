import { Pinecone } from '@pinecone-database/pinecone';

const apiKey = process.env.PINECONE_API_KEY;

if (!apiKey) {
  throw new Error('PINECONE_API_KEY is not defined in the environment variables.');
}

export const pc = new Pinecone({
  apiKey
});


export const index = pc.index({name: process.env.PINCONE_NAME!, namespace: process.env.PINECONE_NAMESPACE!, host: process.env.PINECONE_HOST!});