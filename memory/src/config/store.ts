// contains config of mem0

import 'dotenv/config';
import {MemoryClient} from 'mem0ai';

const client = new MemoryClient({ apiKey: process.env.MEM0_API_KEY!});


export default client;