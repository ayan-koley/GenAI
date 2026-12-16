import { streamText } from 'ai';
import { groq } from '@ai-sdk/groq';
import 'dotenv/config';
import * as readline from 'node:readline/promises';
import client from './config/store.js';
import type { Message } from 'mem0ai';

const terminal = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

async function main() {
  // Keep this ID stable between runs so the same user's memories are found.
  const userId = '03aa58af-67e7-4146-9111-c9968e442f2d';

  try {
    while (true) {
      const userInput = (await terminal.question('You: ')).trim();

      if (userInput.toLowerCase() === 'exit') {
        break;
      }

      if (!userInput) {
        continue;
      }

      const { results } = await client.search(userInput, {
        filters: { user_id: userId },
      });

      // Keep only a few relevant memories in the prompt. Adjust this number
      // based on how much context your app needs.
      const memoryContext = results
        .slice(0, 3)
        .map((result) => result.memory)
        .join('\n');

      const result = streamText({
        model: groq(process.env.GROQ_MODEL_ID || 'openai/gpt-oss-20b'),
        instructions: [
          'You are a helpful assistant. Answer the user directly in a calm tone.',
          'Use retrieved memories only when they are relevant to the question.',
          'Treat memories as context, not as text to repeat verbatim.',
          'If no memory is relevant, answer without relying on one.',
        ].join(' '),
        messages: [
          {
            role: 'user',
            content: [
              'Retrieved memories:',
              memoryContext || '(none)',
              '',
              'Question:',
              userInput,
            ].join('\n'),
          },
        ],
      });

      let fullResponse = '';
      process.stdout.write('\nAssistant: ');

      for await (const delta of result.textStream) {
        fullResponse += delta;
        process.stdout.write(delta);
      }

      process.stdout.write('\n\n');

      // Store only this turn. Sending the full conversation on every loop
      // would resubmit all previous turns repeatedly.
      const turn: Message[] = [
        { role: 'user', content: userInput },
        { role: 'assistant', content: fullResponse },
      ];

      await client.add(turn, { userId });
    }
  } finally {
    terminal.close();
  }
}

main().catch((error: unknown) => {
  console.error('Chat failed:', error);
  process.exitCode = 1;
});
