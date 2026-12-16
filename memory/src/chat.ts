import { streamText , type ModelMessage} from 'ai';
import { groq } from '@ai-sdk/groq'
import 'dotenv/config';
import * as readline from 'node:readline/promises';
import client from './config/store.js';
import type { Message } from 'mem0ai'


const terminal = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});


async function main() {
    const userId = "03aa58af-67e7-4146-9111-c9968e442f2d"; // generate a random id
    
    const messages: Message[] = [];
    while (true) {
        const userInput = await terminal.question('You: ');

        const fetchMemory = await client.search(userInput, { filters: { user_id: userId } });
        const searchResults = fetchMemory.results.map((result) => result.memory).join('\n');
        // console.log(searchResults);

        const result = streamText({
            model: groq(process.env.GROQ_MODEL_ID || 'openai/gpt-oss-20b'),
            instructions: 'You are a helpful assistant. and try to answer the question in one lnear a calm tone.',
            messages: [
                {
                    role: 'user',
                    content: userInput,
                },
                {
                    role: 'assistant',
                    content: fetchMemory.results[0]?.memory || 'No record found in memory.',
                }
            ],
        });

        let fullResponse = '';
        process.stdout.write('\nAssistant: ');
        for await (const delta of result.textStream) {
            fullResponse += delta;
            process.stdout.write(delta);
        }
        process.stdout.write('\n\n');
        messages.push({ role: 'user', content: userInput });
        messages.push({ role: 'assistant', content: fullResponse });

        client.add(
           messages,
           {
                userId
           }
        )
        // messages.push({ role: 'assistant', content: fullResponse });
    }
}

main().catch(console.error);