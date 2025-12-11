const {
  BaseMessage,
  HumanMessage,
  AIMessage,
  SystemMessage,
} = require("@langchain/core/messages"); // 消息类路径正确
const { ChatPromptTemplate } = require("@langchain/core/prompts"); // 提示模板单独导
const { Document } = require("@langchain/core/documents");
const z = require("zod");
const { StateGraph, END } = require("@langchain/langgraph");
const { ChatOpenAI } = require("@langchain/openai");

const { retriever } = require("./Retriever.js");
const { ragChain } = require("./RagChain.js");
// ======================== 1. 定义结构化输出 Schema（替代 Pydantic） ========================
// 话题校验 Schema（对应 Python 的 TopicGrade）
const TopicGradeSchema = z.object({
  response: z.enum(["Yes", "No"]).describe(
    "Is the question about the target topics? If yes -> 'Yes'; if not -> 'No'"
  ),
});

// 文档相关性校验 Schema（对应 Python 的 RelevanceGrade）
const RelevanceGradeSchema = z.object({
  response: z.enum(["Yes", "No"]).describe(
    "Is the document relevant to the user's question? If yes -> 'Yes'; if not -> 'No'"
  ),
});

// ======================== 2. 定义对话状态类型（替代隐式的 DialogState） ========================
/**
 * @typedef {Object} DialogState
 * @property {BaseMessage} question - 用户当前问题
 * @property {BaseMessage[]} turns - 对话历史（包含用户/AI 消息）
 * @property {Document[]} retrievedDocs - 检索到的文档
 * @property {string} topicFlag - 话题校验结果（Yes/No）
 * @property {string} refinedQuery - 改写后的查询语句
 * @property {boolean} readyForResponse - 是否可生成有效回答
 * @property {number} refinementAttempts - 查询优化次数
 */

// ======================== 3. 初始化核心组件（需替换为你的实际配置） ========================
// 初始化 LLM（示例：OpenAI GPT-4o，可替换为其他支持的模型）
const llm = new ChatOpenAI({
  // 此处以qwen-plus为例，您可按需更换模型名称。模型列表：https://help.aliyun.com/zh/model-studio/getting-started/models
  model: "qwen-plus",
  apiKey: process.env.DASHSCOPE_API_KEY,
  configuration: {
    baseURL: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    // other params...
  },
  streaming: true
  // other params...
});


// 初始化 RAG 生成链（示例，需替换为你的实际生成逻辑）


// ======================== 4. 实现核心节点函数 ========================


async function rephraseQuery(state) {
  console.log(`Entering rephraseQuery with state:`, state);
  // 重置派生字段
  state.retrievedDocs = [];
  state.topicFlag = "";
  state.refinedQuery = "";
  state.readyForResponse = false;
  state.refinementAttempts = 0;

  // // 初始化对话历史
  // if (!state.turns || state.turns.length === 0) {
  //   state.turns = [];
  // }

  // 新增当前问题到历史（避免重复）
  // if (!state.turns.some(turn => turn.content === state.question.content)) {
  //   state.turns.push(state.question);
  // }


  // 多轮对话：改写为独立查询；首轮：直接使用原问题
  if (state.turns.length > 1) {

    const chatHistory = state.turns.length <= 4 ? state.turns.slice(0, -1) : state.turns.slice(0, 4); // 排除当前问题
    console.log(chatHistory);
    const questionText = state.question.content;
    
    const prompt = ChatPromptTemplate.fromMessages([
      // 系统消息：强化角色定位 + 明确改写规则 + 约束输出
      new SystemMessage({
        content: `
    你是电商知识文档平台的专属智能改写助手，核心任务是将用户多轮对话中的问题改写为「独立可检索、精准匹配电商知识文档」的单轮查询语句，需严格遵循以下规则：

    ### 核心改写规则
    1. 保留核心信息：必须保留与电商知识文档相关的核心要素（核心诉求：查询/解释/操作指引）；
    2. 过滤冗余信息：剔除寒暄（如“你好”“谢谢”）、重复表述、与电商业务无关的闲聊、LLM 回复中的非用户诉求内容；
    3. 保证独立性：改写后的查询无需依赖对话上下文，单独检索即可精准匹配对应电商知识文档；
    4. 保持语义一致：不增删、不篡改用户原始诉求，仅优化表述使其符合检索逻辑；
    5. 输出极简：仅返回改写后的查询语句，无任何额外解释、说明、标点冗余。
    6. 如果不属于电商知识文档内容，输出原语句，不进行改写
    ### 错误示例（需规避）
    - 原始多轮：用户问“你好，我想查售后退款的流程”→ 错误输出：“用户想知道售后退款流程”（冗余前缀）；
    - 正确输出：“电商知识文档中售后退款的流程”。
        `.trim()
      }),
      // 对话上下文：标准化格式展示，让模型更易解析
      new HumanMessage({
        content: `### 对话上下文（轮次顺序：由旧到新）
    ${chatHistory.map((item, index) => `轮次${index+1}：【${item.role === 'user' ? '用户' : '助手'}】${item.content}`).join('\n')}
        `.trim()
      }),
      // 用户当前问题：明确标注，与上下文区分
      new HumanMessage({
        content: `### 用户当前需要改写的问题
    ${questionText}

    ### 输出要求
    仅返回改写后的独立可检索查询语句，无需其他内容。`.trim()
      }),
    ]);
    
    const promptValue = await prompt.format({});
    const response = await llm.invoke(promptValue);
    state.refinedQuery = response.content.trim();
    console.log(`rephraseQuery: Rephrased to: ${state.refinedQuery}`);
  } else {
    state.refinedQuery = state.question.content;
  }
  return state;
}

/**
 * 分类话题（判断是否属于目标话题）
 * @param {DialogState} state 
 * @returns {Promise<DialogState>}
 */
async function classifyTopic(state) {
  console.log("Entering classifyTopic");
  const prompt = ChatPromptTemplate.fromMessages([
    new SystemMessage({
      content: `你是电商平台的话题分类器，判断用户问题是否属于以下核心话题：
1. 有关各类业务场景下各种规定的知识查询
2. 有关各类业务场景下各种问题的处理方式询问
如果问题属于以上任一话题，回复'Yes'；否则回复'No'。
同时请你以 JSON 形式返回，返回字段为: {response: Yes/No}。`
    }),
    new HumanMessage({ content: `User question: ${state.refinedQuery}` }),
  ]);

  // 绑定结构化输出
  const structuredLlm = llm.withStructuredOutput(TopicGradeSchema);
  const grader = prompt.pipe(structuredLlm);
  const result = await grader.invoke({});
  state.topicFlag = result.response.trim();
  console.log(`classifyTopic: topicFlag = ${state.topicFlag}`);
  return state;
}

/**
 * 话题路由（根据话题结果跳转节点）
 * @param {DialogState} state 
 * @returns {Promise<string>}
 */
async function topicRouter(state) {
  console.log("Entering topicRouter");
  if (state.topicFlag?.trim().toLowerCase() === "yes") {
    console.log("Routing to fetchDocs");
    return "fetchDocs";
  } else {
    console.log("Routing to rejectOffTopic");
    return "rejectOffTopic";
  }
}

/**
 * 检索文档
 * @param {DialogState} state 
 * @returns {Promise<DialogState>}
 */
async function fetchDocs(state) {
  console.log("Entering fetchDocs");
  const {docs, refs} = await retriever.invoke(state.refinedQuery);
  console.log(`fetchDocs: Retrieved ${docs.length} documents`);
  state.retrievedDocs = docs;
  state.refs = refs;
  return state;
}

/**
 * 评估文档相关性（过滤无关文档）
 * @param {DialogState} state 
 * @returns {Promise<DialogState>}
 */
async function evaluateDocs(state) {
  console.log("Entering evaluateDocs");
  const structuredLlm = llm.withStructuredOutput(RelevanceGradeSchema);
  const relevantDocs = [];

  console.log()
  for (const doc of state.retrievedDocs) {
    const prompt = ChatPromptTemplate.fromMessages([
      new SystemMessage({
        content: `你是电商平台文档相关性评估器，仅回答'Yes'或'No'。
如果文档包含用户问题相关的电商知识信息（有关各类业务场景下各种规定的知识查询/各种问题的处理方式询问），回复'Yes'；否则回复'No'。
你需要注意文档中信息的上下文，如 "本规则适用于所有商家" 你需要弄清楚 "本规则" 具体指哪些规则，避免不同规则的使用范围不同导致的误解
同时请你以 JSON 形式返回，返回字段为: {response: Yes/No}。`
      }),
      new HumanMessage({
        content: `User question: ${state.refinedQuery}\n\nRetrieved document:\n${doc.pageContent}`
      }),
    ]);

    const grader = prompt.pipe(structuredLlm);
    const result = await grader.invoke({});
    console.log(`Evaluating doc: ${doc.pageContent.slice(0, 30)}... Result: ${result.response.trim()}`);

    if (result.response.trim().toLowerCase() === "yes") {
      relevantDocs.push(doc);
    }
  }

  state.retrievedDocs = relevantDocs;
  state.readyForResponse = relevantDocs.length > 0;
  console.log(`evaluateDocs: readyForResponse = ${state.readyForResponse}`);
  return state;
}

/**
 * 决策路由（根据文档评估结果跳转）
 * @param {DialogState} state 
 * @returns {Promise<string>}
 */
async function decisionRouter(state) {
  console.log("Entering decisionRouter");
  const attempts = state.refinementAttempts || 0;
  if (state.readyForResponse) {
    console.log("Routing to createResponse");
    return "createResponse";
  } else if (attempts >= 2) {
    console.log("Routing to fallbackResponse");
    return "fallbackResponse";
  } else {
    console.log("Routing to tweakQuestion");
    return "tweakQuestion";
  }
}

/**
 * 微调查询（提升检索效果，最多2次）
 * @param {DialogState} state 
 * @returns {Promise<DialogState>}
 */
async function tweakQuestion(state) {
  console.log("Entering tweakQuestion");
  const attempts = state.refinementAttempts || 0;
  if (attempts >= 2) {
    console.log("Max attempts reached");
    return state;
  }

  const originalQuery = state.refinedQuery;
  const prompt = ChatPromptTemplate.fromMessages([
    new SystemMessage({
      content: `你是电商平台知识文档库智能助手，需微调查询语句以提升知识库检索效果，保留有关各类业务场景下各种规定的知识查询/各种问题的处理方式询问等核心信息，仅做小幅调整（如补充关键词、明确场景）。`
    }),
    new HumanMessage({ content: `Original question: ${originalQuery}` }),
  ]);

  const promptValue = await prompt.format({});
  const response = await llm.invoke(promptValue);
  state.refinedQuery = response.content.trim();
  state.refinementAttempts = attempts + 1;
  console.log(`tweakQuestion: Refined to: ${state.refinedQuery}`);
  return state;
}

/**
 * 生成有效回答
 * @param {DialogState} state 
 * @returns {Promise<DialogState>}
 */
async function createResponse(state) {
  console.log("Entering createResponse（流式）");
  // if (!state.turns || state.turns.length === 0) {
  //   throw new Error("State must include 'turns' before generating an answer.");
  // }

  // 初始化流式变量
  let fullResponse = "";
  state.streamingContent = "";
  state.isStreaming = true;

  // try {
    // 调用ragChain.stream并遍历其迭代器

    const stream = await ragChain.invoke({
      history: state.turns,
      context: state.retrievedDocs,
      question: state.refinedQuery,
    });
    state.response = stream; 
    // console.log(stream.content);
    return state;
  //   // 逐块处理LLM流式输出
  //   for await (const chunk of stream) {
  //     const content = chunk.content || "";
  //     if (content) {
  //       fullResponse += content;
  //       // 更新状态字段
  //       state.streamingContent = fullResponse;
  //       state.isStreaming = true;
  //       // 🔥 核心：yield返回更新后的状态（LangGraph才能捕获到内容）
  //       yield { ...state };
  //     }
  //   }

  //   // 流式结束：更新状态并yield最终结果
  //   state.turns.push(new AIMessage({ content: fullResponse }));
  //   state.streamingContent = fullResponse;
  //   state.isStreaming = false;
  //   console.log(`createResponse: Final Answer: ${fullResponse}`);
  //   yield { ...state };

  // } catch (error) {
  //   console.error("createResponse流式处理失败：", error);
  //   // 异常处理：返回兜底状态
  //   state.streamingContent = "抱歉，生成回答时出错，请重试。";
  //   state.isStreaming = false;
    // yield { ...state };
  // }
}

async function* charStreamGenerator(str) {
  for await (const char of str) {
    yield {
        "lc": 1,
        "type": "constructor",
        "id": [
            "langchain_core",
            "messages",
            "AIMessageChunk"
        ],
          "content": char,
          "tool_call_chunks": [],
          "additional_kwargs": {},
          "id": "",
          "response_metadata": {
              "prompt": 0,
              "completion": 0,
              "model_provider": "openai",
              "usage": {}
          },
          "tool_calls": [],
          "invalid_tool_calls": []
    }
  }
}

/**
 * 兜底回复（多次优化仍无结果）
 * @param {DialogState} state 
 * @returns {Promise<DialogState>}
 */
async function fallbackResponse(state) {
  console.log("Entering fallbackResponse");
  if (!state.turns) state.turns = [];
  const msg = "抱歉，我仅能解答电商平台相关业务场景的相关知识问题，其他问题无法回复哦～";
  state.response = charStreamGenerator(msg);
  // state.turns.push(new AIMessage({
  //   content: "抱歉，我仅能解答电商平台相关业务场景的相关知识问题，其他问题无法回复哦～"
  // }));
  return state;
}

/**
 * 拒绝非目标话题
 * @param {DialogState} state 
 * @returns {Promise<DialogState>}
 */
async function rejectOffTopic(state) {
  console.log("Entering rejectOffTopic");
  if (!state.turns) state.turns = [];
  const msg = "I can't respond to that!";
  state.response = charStreamGenerator(msg);
  // state.turns.push(new AIMessage({
  //   content: "I can't respond to that!"
  // }));
  return state;
}

// ======================== 5. 构建 LangGraph 状态机 ========================

// 定义状态图（指定初始状态结构）
const workflow = new StateGraph({
  channels: {
    question: { default: () => new HumanMessage({ content: "" }) },
    turns: { default: () => [] },
    retrievedDocs: { default: () => [] },
    topicFlag: { default: () => "" },
    refinedQuery: { default: () => "" },
    readyForResponse: { default: () => false },
    refinementAttempts: { default: () => 0 },
    streamingContent: { default: () => "" }, // 新增：流式累计内容
    isStreaming: { default: () => false },    // 新增：流式状态标记
    response: {default: () => ""},
    refs: {default: () => []}
  },
});

// 添加节点
workflow
  .addNode("rephraseQuery", rephraseQuery)
  .addNode("classifyTopic", classifyTopic)
  .addNode("fetchDocs", fetchDocs)
  .addNode("evaluateDocs", evaluateDocs)
  .addNode("tweakQuestion", tweakQuestion)
  .addNode("createResponse", createResponse)
  .addNode("fallbackResponse", fallbackResponse)
  .addNode("rejectOffTopic", rejectOffTopic);

// 添加路由（条件跳转）
workflow
  .addEdge("rephraseQuery", "classifyTopic")
  .addConditionalEdges("classifyTopic", topicRouter, {
    fetchDocs: "fetchDocs",
    rejectOffTopic: "rejectOffTopic",
  })
  .addEdge("fetchDocs", "evaluateDocs")
  .addConditionalEdges("evaluateDocs", decisionRouter, {
    createResponse: "createResponse",
    fallbackResponse: "fallbackResponse",
    tweakQuestion: "tweakQuestion",
  })
  .addEdge("tweakQuestion", "fetchDocs") // 优化后重新检索
  .addEdge("createResponse", END)
  .addEdge("fallbackResponse", END)
  .addEdge("rejectOffTopic", END);

// 设置初始节点
workflow.setEntryPoint("rephraseQuery");

// 编译状态机
const ragGraph = workflow.compile();
// ======================== 6. 测试运行 ========================
// async function runTest() {
//   // 模拟用户提问
//   const initialState = {
//     question: new HumanMessage({
//       content: "对于不同的类目，平台目前有哪些不同的入驻要求" // 目标话题：老板信息
//     }),
//   };

// for await (const output of await app.stream(initialState)) {
//   for (const [key, value] of Object.entries(output)) {
//     const lastMsg = output[key].messages[output[key].messages.length - 1];
//     console.log(`Output from node: '${key}'`);
//     console.log({
//       type: lastMsg._getType(),
//       content: lastMsg.content,
//       tool_calls: lastMsg.tool_calls,
//     });
//     console.log("---\n");
//   }
// }
  // 执行工作流
  // const result = await app.invoke(initialState);
  // console.log("\nFinal Result:", result.turns[result.turns.length - 1].content);
// }

// 运行测试（需配置 OPENAI_API_KEY 环境变量）
// runTest().catch(console.error);


// ======================== 7. 流式调用测试函数 ========================
// async function runStreamingTest() {
//   // 1. 初始化初始状态（用户问题）
//   const initialState = {
//     question: new HumanMessage({
//       content: "对于不同的类目，平台目前有哪些不同的入驻要求"
//     }),
//     // 初始化流式相关字段
//     streamingContent: "",
//     isStreaming: false
//   };

//   try {
//     // 2. 调用ragGraph.stream()，返回流式迭代器
//     const stream = ragGraph.stream(initialState);

//     console.log("=== 开始流式输出 ===");
//     // 3. 遍历流式迭代器（逐块处理）
//     for await (const chunk of stream) {
//       // chunk的结构：{ 节点名: 该节点的状态 }，例如 { createResponse: { ...状态 } }
//       const [nodeName, nodeState] = Object.entries(chunk)[0];
      
//       // 仅处理createResponse节点的流式输出
//       if (nodeName === "createResponse") {
//         // 正在流式输出：逐字打印
//         if (nodeState.isStreaming) {
//           // 取最新的字符（累计内容的最后一位），实现逐字输出
//           const latestChar = nodeState.streamingContent.slice(-1);
//           process.stdout.write(latestChar); // 不换行，逐字拼接
//         } 
//         // 流式输出结束：打印最终结果
//         else {
//           console.log("\n=== 流式输出结束 ===");
//           console.log("最终回答：", nodeState.streamingContent);
//         }
//       }

//       // 可选：处理其他节点的输出（如rejectOffTopic/fallbackResponse）
//       if (nodeName === "rejectOffTopic" || nodeName === "fallbackResponse") {
//         console.log("\n非目标话题/兜底回复：", nodeState.turns[nodeState.turns.length - 1].content);
//       }
//     }
//   } catch (error) {
//     console.error("流式调用失败：", error);
//   }
// }

// // 执行流式测试
// runStreamingTest().catch(console.error);

module.exports = {
  ragGraph
}