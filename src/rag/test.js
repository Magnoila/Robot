require('dotenv').config();
const { ChatOpenAI } = require('@langchain/openai'); 

// 初始化LLM实例（通义千问兼容OpenAI接口）
const llm = new ChatOpenAI({
  model: "qwen-plus", // 可替换为qwen-turbo/qwen-max等
  apiKey: process.env.DASHSCOPE_API_KEY, // 从环境变量获取API Key
  configuration: {
    baseURL: "https://dashscope.aliyuncs.com/compatible-mode/v1", // 阿里云通义千问兼容接口
  },
  temperature: 0.1, // 可选：降低随机性
  streaming: true, // 显式开启流式（默认已开启，可省略）
});

// 流式调用函数
const chat = async function() {
  console.log('流式输出结果：');
  console.log('---------------------------');

  // 调用stream方法获取流式迭代器（替代原invoke）
  const stream = await llm.stream([
    {
      role: "system",
      content: "You are a helpful assistant that translates English to French. Translate the user sentence.",
    },
    {
      role: "user",
      content: "I love programming.",
    },
  ]);

  // 异步遍历流式数据块（逐块输出）
  for await (const chunk of stream) {
    // 使用process.stdout.write避免换行，模拟「打字机」效果
    process.stdout.write(chunk.content);
  }

  // 流式结束后换行
  console.log('\n---------------------------');
  console.log('流式输出完成');
};

// 执行函数并捕获异常
chat().catch((err) => {
  console.error('流式调用失败：', err);
});