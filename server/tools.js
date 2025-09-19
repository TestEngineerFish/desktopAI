const { tool } = require('@langchain/core/tools');
const { z } = require('zod');

const getWeather = tool(({ city }) => `It's always sunny in ${city}!`, {
    name: 'get_weather_for_location',
    description: 'Get the weather for a given city',
    schema: z.object({
        city: z.string(),
    }),
});

const USER_LOCATION = {
    '1': 'Florida',
    '2': 'SF',
};

const getUserLocation = tool(
    (_args, config) => {
        const ctx = (config && config.context) || {};
        const userId = (ctx && ctx.user_id) || '1';
        console.log('user_id', ctx);
        return USER_LOCATION[String(userId)] || 'Florida';
    },
    {
        name: 'get_user_location',
        description: 'Retrieve user information based on user ID',
        schema: z.object({}),
    }
);

module.exports = { getWeather, getUserLocation };