const OpenAI = require('openai');

const openai = new OpenAI(
    {
        // 若没有配置环境变量，请用百炼API Key将下行替换为：apiKey: "sk-xxx",
        apiKey: process.env.DASHSCOPE_API_KEY,
        baseURL: "https://dashscope.aliyuncs.com/compatible-mode/v1"
    }
);

const LLM = {
    async chat(prompt, query, information, picUrl) {
        // console.log(`query is ${query}, document is ${information}`);
        const messages = [
                { role: "system", content: prompt },
                { role: "user", content: []}
            ];
        if (picUrl) {
            messages[1]["content"].push({
                    type: "image_url",
                    image_url: {
                        "url": picUrl
                    }
                });
        }
        messages[1]["content"].push({
                    type: "text",
                    text:`问题： ${query}。\n 资料： ${JSON.stringify(information)}。` 
                });
        const stream = await openai.chat.completions.create({
            model: "qwen3-vl-plus",  //此处以qwen-plus为例，可按需更换模型名称。模型列表：https://help.aliyun.com/zh/model-studio/getting-started/models
            messages: messages,
            stream: true,
            stream_options: { include_usage: true }
        });
        return stream;
    },

    async getPicDescription(pic_prompt, picPath) {
        const response = await openai.chat.completions.create({
            model: "qwen3-vl-plus",  // 此处以qwen3-vl-plus为例，可按需更换模型名称。模型列表：https://help.aliyun.com/zh/model-studio/models
            messages: [
            { role: "system", content: pic_prompt },
            {
                role: "user",
                content: [{
                    type: "image_url",
                    image_url: {
                        "url": picPath
                    }
                },
                {
                    type: "text",
                    text: "将图像转换为文字描述"
                }
                ]
            }
            ]
        });
        return response.choices[0].message.content;
    },

    // async getQuery(prompt, query, information, picUrl) {
    //     const messages = [
    //             { role: "system", content: prompt },
    //             { role: "user", content: []}
    //         ];
    //     if (picUrl) {
    //         messages[1]["content"].push(               {
    //                 type: "image_url",
    //                 image_url: {
    //                     "url": picUrl
    //                 }
    //             });
    //     }
    //     messages[1]["content"].push(                {
    //                 type: "text",
    //                 text:`问题： ${query}。\n 资料： ${JSON.stringify(information)}。` 
    //             });
    //     const answer = await openai.chat.completions.create({
    //         model: "qwen-plus",  //此处以qwen-plus为例，可按需更换模型名称。模型列表：https://help.aliyun.com/zh/model-studio/getting-started/models
    //         messages: messages,
    //     });
    //     return answer;      
    // },
};


module.exports = {
    LLM: LLM
}

