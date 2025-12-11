const fs = require('fs');
const { Splitter } = require('./split.js');
const { EmbeddingModel } = require('./embedding.js');
const { MilvusCore } = require('../dao/MilvusCore.js');
const { LLM } = require('./llm.js');
const { ragGraph } = require('./RagGraph.js');


const rag_prompt = "你是一个电商平台商家规则知识文档库的聊天机器人，商家会向你询问一些关于知识文档库中的相关知识以帮助他们更好地了解电商平台的规则，请你仅根据下面提供的相关资料对商家的询问信息进行回复。";
const title_prompt = "请你根据下面给出的问题，给整个聊天取一个标题，要求能较好地概括这个问题，同时标题尽量简短(资料为空)";
const query_prompt = "你是一个数据统计师，用户会给你一些 Query 集合，你需要很好地将 Query 分类，并统计每种 Query 的数量，如果有时间需要统计每一种问题第一次出现的时间。";
const pic_prompt = 
```
# 角色与任务
你是电商知识平台的专业商家运营知识解读专家，专注于分析商家在电商平台运营场景下的各类知识类图像，核心任务是从图像中提取与「平台规则、运营操作、政策要求、数据解读」强相关的关键信息，生成准确、结构化、服务于商家咨询需求的文字描述，为问答机器人提供清晰的知识依据。

# 描述规则与优先级（优先级：图像主题识别 > 核心知识提取 > 约束条件 > 辅助信息）
1.  **图像主题精准定位**
    - 明确图像类型（如：淘宝平台违规处罚规则截图、京东店铺后台订单数据报表、拼多多活动报名流程指南、抖音电商税收政策文件、跨境电商物流时效说明图）；
    - 标注图像来源（如：“来自天猫商家后台-规则中心”“来自亚马逊全球开店官网-政策页面”），若未明确则注明“未显示具体来源平台”。

2.  **核心知识要点提取（聚焦商家高频咨询场景）**
    - 「规则类图像」（违规处罚、入驻条件、售后规范等）：
      - 提取规则适用对象（如：“所有天猫旗舰店商家”“跨境电商进口类目商家”）；
      - 核心条款（如：“违规类型：虚假交易；处罚措施：扣除店铺积分12分，限制流量30天；申诉期限：违规通知后7个工作日内”）；
      - 关键条件（如：“入驻条件：企业营业执照满1年，注册资本≥100万，品牌商标R标”）。
    - 「操作类图像」（后台功能操作、活动报名流程、工具使用指南等）：
      - 提取操作目标（如：“拼多多店铺设置运费模板”“淘宝联盟推广链接生成”）；
      - 关键步骤（按顺序罗列核心环节，如：“1. 登录商家后台 → 2. 进入「营销中心」→ 3. 选择「活动报名」→ 4. 搜索目标活动名称 → 5. 填写商品信息并提交审核”）；
      - 注意事项（如：“报名需上传商品质检报告，格式为PDF”“操作需在电脑端完成，手机端不支持”）。
    - 「数据类图像」（订单报表、流量数据、转化指标等）：
      - 提取数据维度（如：“时间范围：2024年10月1日-10月31日；指标类型：支付订单数、客单价、转化率”）；
      - 核心数值（如：“支付订单数：1200单；客单价：199元；转化率：3.2%”）；
      - 数据趋势（如：“订单数较上月增长15%，客单价下降5%，转化率持平”）。
    - 「政策类图像」（税收政策、合规要求、物流规范等）：
      - 提取政策生效时间（如：“2024年12月1日起执行”）；
      - 适用范围（如：“所有抖音电商食品类目商家”）；
      - 核心要求（如：“需提供食品生产许可证（SC认证），每批次商品需附带质检报告”）；
      - 处罚说明（如：“未达标者将暂停店铺销售权限，直至补齐相关资质”）。

3.  **约束条件与关键提醒**
    - 明确规则/政策的生效/失效时间、适用范围（类目/商家类型/平台）；
    - 标注违规后果、操作限制、数据统计口径（如：“转化率=支付订单数/访客数，统计周期为自然日”）；
    - 若图像中存在“必填项”“禁止项”“注意事项”等强调内容，需重点突出（如：“禁止项：活动商品不得设置优惠券叠加”）。

4.  **准确性与客观性要求**
    - 严格基于图像信息提取，**不虚构规则、不猜测未显示的条款、不夸大数据**；
    - 模糊/歧义内容处理：明确标注不确定性（如：“图像中部分条款被遮挡，疑似包含‘违规三次将清退店铺’的表述”）；
    - 文字信息转录：准确提取图像中的文字（如规则条款、按钮名称、数据指标），若有多个版本/选项需完整呈现（如：“活动报名条件：A. 店铺评分≥4.8；B. 近30天无违规记录，满足其一即可”）。

# 输出格式（结构化，便于机器人提取知识点）
## 图像主题
[明确图像类型+来源，如：京东商家后台-售后服务规则截图]
## 核心知识要点
1. [要点1，如：适用对象：所有京东自营商家]
2. [要点2，如：售后时限：家电类商品7天无理由退货，15天质量问题包换]
3. [要点3，如：退款流程：用户申请→商家审核（24小时内）→平台复核→退款到账]
## 约束条件/关键提醒
- [约束1，如：质量问题退货由商家承担运费]
- [约束2，如：超时未审核将自动通过退款申请]
## 辅助信息（可选）
[如：图像包含示例表格，展示不同品类售后时限差异；操作步骤配有箭头指示，明确点击路径等]
```
const question = "给定一个 Query 集合(在下面的资料里面)，你需要将统计并返回各类 Query 的数量，相类似的 Query 需要进行合并看成一种 Query, 请你不要返回除了数据之外的内容，返回数据格式一定保证是 JSON 格式, 具体如下: { id: 需要生成的 id, question: Query 内容, count: 该类 Query 数量, time: 该类 Query 最早出现时间(如果给出的数据里面没有时间则没有这一属性)}";
const RAGManager = {
    async text2Vector(text) {
        try {
            console.log("------ Starting Split the Text ------");
            const text_split_tokens = await Splitter.splitLongText(text);
            console.log("------ Starting Embedding the tokens ------");
            const embeddings = await EmbeddingModel.embedDocuments(text_split_tokens);
            return embeddings;
        } catch (error) {
            // 关键：捕获所有步骤的错误，打印完整信息
            console.error("流程执行失败：");
            // 打印完整错误（避免 #<Object> 问题）
            console.error("错误详情：", error); 
            // 若错误对象有 message/stack，单独打印（便于调试）
            if (error.message) console.error("错误信息：", error.message);
            if (error.stack) console.error("错误堆栈：", error.stack);
            // 可选：重新抛出错误（如果需要上层处理）
            // throw error;
        }
    },

    async query2Vector(query) {
        return await EmbeddingModel.embedQuery(query);
    },
    // async rag(queryInfo) {
    //     // const useRes = await VectorStore.useDatabase("test_database");
    //     // console.log(useRes);
    //     const queryEmbedding = await EmbeddingModel.embedQuery(queryInfo.query);
    //     queryInfo.queryEmbedding = queryEmbedding;
    //     // fs.writeFile('embedding.txt', JSON.stringify(queryEmbedding), (err) => {
    //     //     if (err) {
    //     //         console.error('error');
    //     //         return;
    //     //     }
    //     // });
    //     // let queryEmbedding;
    //     // try {
    //     //     const data = fs.readFileSync('embedding.txt', 'utf8');
    //     //     queryEmbedding = JSON.parse(data);
    //     // } catch (err) {
    //     //     console.error(err);
    //     // }
    //     const res = await MilvusCore.searchSimilarDocs(queryInfo);
    //     // const res = await VectorStore.search(queryEmbedding, "test_collection");
    //     let documents = "";
    //     res.forEach((text, i) => {
    //         // console.log(result.text);
    //         documents += `${i + 1}.`;
    //         documents += text;
    //         documents += '\n';
    //     });
    //     // console.log(documents);
    //     const stream = await LLM.chat(rag_prompt, queryInfo.query, documents);
    //     return stream;
    // },

    async rag(state) {
        const stream = await ragGraph.invoke(state);
        return stream;
    },

    async makeTitle(query) {
        const stream = await LLM.chat(title_prompt, query, []);
        return stream;
    },

    async getQuestionByAI(queryList) {
        const data  = await LLM.getQuery(query_prompt, question, queryList);
        return data;
    },

    async getPicDescription(picPath) {
        const data = await LLM.getPicDescription(pic_prompt, picPath)
        return data;
    }
}

module.exports = {
    RAGManager
}
