const { env } = require('@xenova/transformers');
env.remoteHost = 'https://hf-mirror.com';
// env.localModelPath = './cache/transformers'; // 可选：设置本地模型缓存路径
const { RecursiveCharacterTextSplitter, TokenTextSplitter } = require("@langchain/textsplitters");
const { AutoTokenizer } = require("@xenova/transformers");
// const { SentenceTransformersEmbeddings } = require("langchain/embeddings");
// const { Chroma } = require("langchain/vectorstores/chroma");
const Splitter = {
  async splitLongText(longText) {
      // ---------------------- 1. 准备测试长文本（可替换为读取文件的文本）----------------------
      
      // ---------------------- 2. 初始化工具（异步，需 await）----------------------
      // 加载 SentenceTransformers Tokenizer（与后续嵌入模型一致）
      const tokenizer = await AutoTokenizer.from_pretrained("Xenova/paraphrase-multilingual-MiniLM-L12-v2")
      
      // 定义 Token 计数函数（用 SentenceTransformers Tokenizer 计数）
      const countSTTokens = (text) => {
        const tokens = tokenizer.encode(text);
        return tokens.length;
      };
      
      // ---------------------- 3. 第一步：RecursiveCharacterTextSplitter 语义分割----------------------
      const primarySplitter = new RecursiveCharacterTextSplitter({
        chunkSize: 500, // 初步分割：500 字符（保语义）
        chunkOverlap: 50, // 重叠 50 字符（避免拆分段落）
        separators: ["\n\n", "\n", "。", "；", "！", "？", "，", " ", ""], // 中文语义边界优先级
        lengthFunction: (text) => text.length, // 按字符计数
      });
      
      // 执行初步分割（LangChain.js 分割器返回 Promise，需 await）
      const primaryChunks = await primarySplitter.splitText(longText);
      // console.log(`第一步语义分割后，块数量：${primaryChunks.length}`);
      // primaryChunks.forEach((chunk, idx) => {
      //   console.log(`  初步块 ${idx + 1}：${chunk.slice(0, 50)}...（长度：${chunk.length} 字符）`);
      // });
      
      // ---------------------- 4. 第二步：TokenTextSplitter 二次 Token 分割----------------------
      const stTokenSplitter = new TokenTextSplitter({
        encodingName: "cl100k_base",
        chunkSize: 2048, // 最终块最大 Token 数（小于模型限制 256）
        chunkOverlap: 20, // 重叠 30 Token（保语义连贯）
        // lengthFunction: countSTTokens, // 按 SentenceTransformers Token 计数
      });
      
      // 对每个初步块执行二次分割
      const finalChunks = [];
      for (const primaryChunk of primaryChunks) {
        const secondaryChunks = await stTokenSplitter.splitText(primaryChunk);
        finalChunks.push(...secondaryChunks);
      }
      
      // ---------------------- 5. 验证最终分割结果----------------------
      // console.log(`\n第二步 Token 分割后，最终块数量：${finalChunks.length}`);
      // finalChunks.forEach((chunk, idx) => {
      //   // const tokenCount = countSTTokens(chunk);
      //   console.log(`\n=== 最终块 ${idx + 1} ===`);
      //   console.log(`文本：${chunk}`);
      //   // console.log(`统计：${chunk.length} 字符 | ${tokenCount} Token`);
      // });
      
      console.log(finalChunks);
      return finalChunks;
  }
}

module.exports = {
  Splitter: Splitter
};