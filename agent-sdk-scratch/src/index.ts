import { Agent, type ITool } from './app/agent.js';

const weatherTool: ITool = {
    name: 'fetchWeatherInfo',
    description: 'Fetches realtime weather data by cityname',
    doc: 'fetchWeatherInfo(cityName: string) => WeatherReport',
    async executor(input) {
        return `it's 30 degree cel in ${input}`;
    }
}

async function init() {

    // build an agent with instruction
    const agent: Agent = Agent.builder()
        .setInstruction("You'r an expert weather agent.")
        .setTool(weatherTool)
        .build();
        
    await agent.run('can you tell me weather of kolkata')

}

init();