/** Builder Design Pattern */

import 'dotenv/config'
import OpenAI from "openai";
import { HARNESS_PROMPT } from "./config.js";


export interface IMessage {
    role: 'user' | 'developer' | 'assistant',
    content: string
}
export interface ITool {
    name: string,
    description: string,
    doc?: string,
    executor: (input: string) => Promise<string>
}

class AgentBuilder {
    private instruction: string | undefined;
    public toolList: ITool[];

    constructor() {
        this.toolList = [];
    }

    // init instruction in the builder
    setInstruction(instruction: string): AgentBuilder {
        this.instruction = instruction;
        return this;
    }

    // build the agent with the provided instruction
    build(): Agent {
        return new Agent(this);
    }

    // getter for instruction
    getInstruction(): string {
        return this.instruction ?? '';
    }

    // set tool into toollist
    public setTool(t: ITool) {
        this.toolList.push(t);
        return this;
    }
}


export class Agent {
    private instruction: string;
    private messagesHistory: IMessage[];
    private toolMap: Map<string, ITool>;
    private MAX_ITERATION = 30;
    private openai: OpenAI;

    constructor(builder: AgentBuilder) {
        this.toolMap = new Map();

        // ref name to tool
        for(const t of builder.toolList) {
            this.toolMap.set(t.name, t);
        }

        this.instruction = `
            ${HARNESS_PROMPT}\n\n

            System Prompt: 
            ${builder.getInstruction()}

            Available tools: 
            ${builder.toolList.map(t => JSON.stringify({functionName: t.name, functionDescription: t.description, functionDocs: t.doc}))}
        `

        this.instruction = builder.getInstruction();
        this.messagesHistory = []

        this.openai = new OpenAI({
            apiKey: process.env.GROQ_API_KEY,
            baseURL: "https://api.groq.com/openai/v1"
        });
    }


    static builder() {
        return new AgentBuilder();
    }

    public async run(query: string) {
        this.messagesHistory.push({role: 'user', content: query})


        for(let i=0; i < this.MAX_ITERATION; i++) {
            // LLM CALL
            const LLM_RESPONSE = await this.openai.chat.completions.create(
                {
                    model: 'openai/gpt-oss-120b',
                    messages: [
                        { role: 'system', content: this.instruction},
                        ...this.messagesHistory.map(msg => 
                        (
                            {
                                role: msg.role,
                                content: msg.content
                            }
                        )
                        )
                    ]
                }
            )
            console.log('LLM_RESPONSE', LLM_RESPONSE.choices[0]?.message.content)
            const llmResponse: string = LLM_RESPONSE.choices[0]?.message.content as string;
            this.messagesHistory.push({role: 'assistant', content: llmResponse})

            const parseRes = JSON.parse(llmResponse);
            // if LLM_RESPONSE.step === 'OUTPUT' -> break loop
            if(parseRes.step === 'OUTPUT') {
                return this.messagesHistory;
            }
            // if LLM_RESPONSE.step === 'TOOL_REQUEST' 
                // find tool --- toolMap.find( LLM_RESPONSE.functionName )
                // execute tool --- tool.executor( LLM_RESPONSE.input )
                // append result into messageHistory
                // continue 

            if(parseRes.step === 'TOOL_REQUEST') {
                const { functionName, input } = parseRes;
                const tool = this.toolMap.get(functionName);
                if(!tool) {
                    this.messagesHistory.push({
                        role: 'developer',
                        content: `Error: Function with name ${functionName} does not exist`
                    })
                    continue;
                }
                const toolResult = await tool.executor(input)
                this.messagesHistory.push({
                    role: 'developer',
                    content: JSON.stringify({
                        functionName,
                        input,
                        toolResult
                    })
                })
                continue;
            }
        }
    }
}