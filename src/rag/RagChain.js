const { ChatOpenAI } = require('@langchain/openai');
// 导入LangChain标准消息类型（处理对话历史）
const { HumanMessage, AIMessage, SystemMessage } = require("@langchain/core/messages");

const llm = new ChatOpenAI({
  model: "qwen-plus",
  apiKey: process.env.DASHSCOPE_API_KEY,
  configuration: {
    baseURL: "https://dashscope.aliyuncs.com/compatible-mode/v1",
  },
  streaming: true, // 显式开启流式
  temperature: 0.1, // 可选：降低随机性，保证客服回答稳定
});

const ragChain = {
  invoke: async ({ history, context, question }) => {
    // 1. 处理上下文：拼接文档内容
    const contextStr = context?.map(doc => doc.pageContent).join("\n\n") || "";
    
    // 2. 处理对话历史：转换为LangChain标准消息格式（关键！原代码未传入历史）
    // const historyMessages = history?.map(msg => {
    //   // 假设history中的msg包含_type字段（如human/ai），适配LangChain消息类型
    //   return msg._getType() === "human" 
    //     ? new HumanMessage({ content: msg.content }) 
    //     : new AIMessage({ content: msg.content });
    // }) || [];

    // 3. 构建System Prompt（客服规则）
    const systemPrompt = new SystemMessage({
      content: `你是电商平台的智能客服，需基于以下上下文回答用户问题，要求：
1. 仅使用文档中的信息，不编造内容；
2. 回答简洁明了，重点突出；
3. 语气友好，符合电商客服话术规范。

【上下文】
${contextStr}`
    });

    // 4. 构建最终的消息列表（系统提示 + 历史消息 + 本次问题）
    const messages = [
      systemPrompt,
      // ...historyMessages,
      new HumanMessage({ content: question })
    ];

    // 5. 调用llm.stream获取流式迭代器（替换原invoke）
    const stream = await llm.stream(messages);
    // 6. 返回流式迭代器，供调用方遍历消费
    return stream;
  },
};

// // -------------------------- 测试调用示例 --------------------------
// async function testRagStream() {
//   try {
//     // 模拟入参
//     const mockParams = {
//       history: [
//         { _getType: () => "human", content: "这个商品能退货吗？" },
//         { _getType: () => "ai", content: "您好，支持7天无理由退货哦～" }
//       ],
//       context: [
//         { pageContent: "退货政策：所有商品支持7天无理由退货，需保证商品未拆封、包装完整；食品类商品非质量问题不支持退货。" },
//         { pageContent: "客服话术规范：回答需包含“您好”“哦～”等语气词，避免生硬。" }
//       ],
//       question: "那食品类的商品可以退吗？"
//     };

//     // 调用ragChain的stream方法获取流式迭代器
//     const stream = await ragChain.stream(mockParams);

//     console.log("客服回答（流式输出）：");
//     console.log("---------------------------");
    
//     // 异步遍历流式数据块，逐块输出
//     let fullAnswer = ""; // 可选：拼接完整回答
//     for await (const chunk of stream) {
//       const content = chunk.content || "";
//       fullAnswer += content;
//       process.stdout.write(content); // 无换行，模拟打字机效果
//     }

//     console.log("\n---------------------------");
//     console.log("完整回答：", fullAnswer);
//   } catch (error) {
//     console.error("流式调用失败：", error);
//   }
// }

// // 执行测试
// testRagStream();

module.exports = {
  ragChain
}