const { DataType } = require('@zilliz/milvus2-sdk-node');
const { milvusClient } = require('../database/milvus.js')
const { EmbeddingModel } = require('../rag/embedding.js');
const EMBEDDING_DIM = 1024;

// -------------------------- 集合名称定义 --------------------------
const COLLECTION_NAMES = {
  USER_QUERY: 'user_query_embeddings', // 用户Query向量集合
  KNOWLEDGE_DOC: 'knowledge_doc_embeddings' // 文档向量集合
};

// -------------------------- 用户 Query 向量集合操作 --------------------------
/**
 * 创建用户 Query 向量集合（仅执行一次）
 */

const MilvusCore = {
  async useDatabase(database) {
      try {
      // 步骤1：检查数据库是否存在（可选）
      const listDBResp = await milvusClient.listDatabases();
      const dbExists = listDBResp.db_names.includes(database);

      // 步骤2：若不存在则创建数据库
      if (!dbExists) {
        await milvusClient.createDatabase({ db_name: database });
        console.log(`数据库 ${database} 创建成功`);
      }

      // 步骤3：切换到目标数据库（核心操作）
      await milvusClient.useDatabase({ db_name: database });
      console.log(`已切换到数据库：${database}`);

      // 验证：列出当前数据库下的集合（确认切换生效）
      const listCollectionsResp = await milvusClient.listCollections();
      console.log(`当前数据库 ${database} 下的集合：`, listCollectionsResp.collection_names);

    } catch (error) {
      console.error('操作数据库失败：', error.message);
    }
  },
  
  async createUserQueryCollection() {
    const collName = COLLECTION_NAMES.USER_QUERY;
    const exists = await milvusClient.hasCollection({ collection_name: collName });
    if (exists.value) {
      console.log(`Query向量集合 ${collName} 已存在，加载到内存`);
      await milvusClient.loadCollection({ collection_name: collName });
      return;
    }
  
    const index_params = [{
      field_name: 'query_embedding',
      index_type: 'IVF_FLAT',
      metric_type: 'COSINE', // 余弦相似度（与文档向量一致）
      // params: JSON.stringify({ nlist: 1024 }),
    }];
    // 1. 创建集合
    await milvusClient.createCollection({
      collection_name: collName,
      fields: [
        // 主键：关联 MySQL chat_content.id
        {
          name: 'chat_content_id',
          data_type: DataType.VarChar,
          max_length: 50,
          is_primary_key: true,
          auto_id: false,
        },
        // Query 向量（核心）
        {
          name: 'query_embedding',
          data_type: DataType.FloatVector,
          dim: EMBEDDING_DIM,
        },
        // 命中文档元数据
        // {
        //   name: 'hit_doc_ids',
        //   data_type: DataType.JSON, // 命中文档ID列表（JSON数组）
        // },
        // {
        //   name: 'hit_doc_count',
        //   data_type: DataType.Int32, // 命中文档数量
        // },
        // 基础筛选元数据
        {
          name: 'user_id',
          data_type: DataType.VarChar,
          max_length: 50,
        },
        {
          name: 'created_at',
          data_type: DataType.Int64, // 毫秒时间戳
        },
      ],
      consistency_level: 'Strong',
      index_params: index_params
    });
  
    // 3. 加载集合到内存
    await milvusClient.loadCollection({ collection_name: collName });
    console.log(`Query向量集合 ${collName} 创建并加载成功`);
  },
  
  /**
   * 插入用户 Query 向量（用户发送Query后调用）
   * @param {Object} data - { chat_content_id, query_embedding, hit_doc_ids, hit_doc_count, user_id, created_at }
   */
  async insertUserQueryVector(data) {
    const collName = COLLECTION_NAMES.USER_QUERY;
    try {
      const entities = [{
        chat_content_id: data['chat_content_id'],
        query_embedding: data['query_embedding'],
        // hit_doc_ids: data['hit_doc_ids'],
        // hit_doc_count: data['hit_doc_count'],
        user_id: data['user_id'],
        created_at: data['created_at'], // 转毫秒时间戳
      }];
      
      const res = await milvusClient.insert({ collection_name: collName, data: entities });
      // console.log(res);
      // if (!res.success) throw new Error(res.error_message);
      console.log(`Query向量插入成功：chat_content_id=${data.chat_content_id}`);
      return res;
    } catch (err) {
      console.error('Query向量插入失败：', err);
      throw err;
    }
  },
  
  // -------------------------- 文档向量集合操作 --------------------------
  /**
   * 创建知识文档向量集合（仅执行一次）
   */
  async createKnowledgeDocCollection() {
    const collName = COLLECTION_NAMES.KNOWLEDGE_DOC;
    try {
      const exists = await milvusClient.hasCollection({ collection_name: collName });
      if (exists.value) {
        console.log(`文档向量集合 ${collName} 已存在，加载到内存`);
        await milvusClient.loadCollection({ collection_name: collName });
        return;
      }
    
      const index_params = [{
        // collection_name: collName,
        field_name: 'doc_embedding',
        index_type: 'IVF_FLAT',
        metric_type: 'COSINE', // 与Query向量相似度计算一致
        // params: JSON.stringify({ nlist: 1024 }),
      }];
      // 1. 创建集合
      await milvusClient.createCollection({
        collection_name: collName,
        fields: [
          {
            name: 'id',
            data_type: DataType.Int64,
            is_primary_key: true,
            autoID: true
          },
          // 主键：关联 MySQL knowledge_doc.doc_id
          {
            name: 'doc_id',
            data_type: DataType.VarChar,
            max_length: 50,
            // is_primary_key: true,
            // auto_id: false,
          },
          // 文档分块ID（大文档分块向量化用）
          {
            name: 'chunk_id',
            data_type: DataType.VarChar,
            max_length: 64,
          },
          // 文档向量（核心）
          {
            name: 'doc_embedding',
            data_type: DataType.FloatVector,
            dim: EMBEDDING_DIM, // 与Query向量维度一致
          },
          // 文档元数据（冗余存储，避免跨库查询）
          {
            name: 'doc_title',
            data_type: DataType.VarChar,
            max_length: 200,
          },
          {
            name: 'doc_business',
            data_type: DataType.VarChar,
            max_length: 50,
          },
          {
            name: 'doc_scene',
            data_type: DataType.VarChar,
            max_length: 50,
          },
          {
            name: 'doc_status',
            data_type: DataType.VarChar,
            max_length: 20,
          },
          {
            name: 'chunk_content',
            data_type: DataType.VarChar, // 分块内容（大文档用）
            max_length: 2048,
          },
          {
            name: 'created_at',
            data_type: DataType.Int64,
          },
        ],
        consistency_level: 'Strong',
        index_params: index_params
      });
    } catch (error) {
      console.log(error);
    }
  
  
    // 3. 加载集合到内存
    await milvusClient.loadCollection({ collection_name: collName });
    console.log(`文档向量集合 ${collName} 创建并加载成功`);
  },
  
  /**
   * 插入文档向量（文档新增/更新后调用）
   * @param {Object[]} docs - 文档向量数组，单条格式：{ doc_id, chunk_id, doc_embedding, doc_title, doc_business, doc_scene, doc_status, chunk_content }
   */
  async insertKnowledgeDocVector(docs) {
    const collName = COLLECTION_NAMES.KNOWLEDGE_DOC;
    try {
      // const now = Date.now();
      // const entities = docs.map(doc => ({
      //   doc_id: doc['doc_id'],
      //   chunk_id: doc['chunk_id'] || `${'doc[doc_id]'}_chunk_00`,
      //   doc_embedding: doc['doc_embedding'],
      //   doc_business: doc['doc_business'],
      //   doc_scene: doc['doc_scene'],
      //   doc_title: doc['doc_title'],
      //   doc_status: doc['doc_status'] || '1',
      //   chunk_content: doc['chunk_content'] || '',
      //   created_at: now,
      // }));
      // console.log(docs);
      // let res;
      // for (const doc of docs) {
      //   let res = await milvusClient.insert({ collection_name: collName, data: [doc] });
      //   console.log(res);
      // }
      res = await milvusClient.insert({ collection_name: collName, data: docs });
      // console.log(docs);
      // let res;
      // for (let doc of docs) {
      //   console.log(doc);
      //   res = await milvusClient.insert({ collection_name: collName, data: docs}); 
      // }
      // console.log(res);
      // console.log(`文档向量插入成功：doc_id=${docs.map(d => d.doc_id).join(',')}`);
      // console.log(res);
      return res;
    } catch (err) {
      console.error('文档向量插入失败：', err);
      throw err;
    }
  },
  
  /**
   * Query 匹配相似文档（核心功能）
   * @param {number[]} queryEmbedding - 用户Query的embedding向量
   * @param {Object} filters - 筛选条件：{ docCategory, docStatus }
   * @param {number} limit - 返回相似文档数量
   * @returns {Object[]} 匹配结果（含相似度）
   */
  async searchSimilarDocs(queryInfo, filters = {}, limit = 3, add = true) {
    const collName = COLLECTION_NAMES.KNOWLEDGE_DOC;
    try {
      // 构建筛选条件
      let filterStr = '';
      if (filters.docBusiness) filterStr += `doc_Business == "${filters.docBusiness}"`;
      if (filters.docBusiness) filterStr += filterStr ? `AND doc_scene == "${filters.docScene}"` : `doc_status == ${filters.docScene}$`;
      if (filters.docStatus) filterStr += filterStr ? ` AND doc_status == "${filters.docStatus}"` : `doc_status == "${filters.docStatus}"`;
  
      const res = await milvusClient.search({
        collection_name: collName,
        data: queryInfo.queryEmbedding,
        limit: limit,
        // output_fields: ['doc_id', 'chunk_id', 'doc_title', 'doc_business', 'doc_scene', 'chunk_content'],
        // filter: filterStr,
        metric_type: 'COSINE',
        // params: JSON.stringify({ nprobe: 10 }),
      });
  
      // if (add) {
      //   await this.insertUserQueryVector({
      //     chat_content_id: queryInfo['chatContentId'],
      //     query_embedding: queryInfo['queryEmbedding'],
      //     hit_doc_ids: res.results.map(item => item['doc_id']),
      //     hit_doc_count: res.results.length,
      //     user_id: queryInfo['userId'],
      //     created_at: queryInfo['createdAt']
      //   });
      //   // console.log(tres);
      // }
      // 格式化结果
      // return res.results[0].data.map(item => ({
      //   doc_id: item.entity.doc_id,
      //   doc_name: item.entity.doc_name,
      //   category: item.entity.doc_category,
      //   matched_content: item.entity.chunk_content,
      //   similarity: item.score.toFixed(4), // 相似度（0~1）
      // }));
      // console.log(res);
      return res.results;
    } catch (err) {
      console.error('文档相似度检索失败：', err);
      throw err;
    }
  },

  async searchSimilarQuery(queryEmbedding, limit = 1) {
    const collName = COLLECTION_NAMES.USER_QUERY;
    const res = await milvusClient.search({
      collection_name: collName,
      data: queryEmbedding,
      limit: limit,
      metric_type: 'COSINE',
      output_fields: ["chat_content_id"],
      params: {
          "radius": 0.8,
      }
    });
    return res;
  },
  
  /**
   * 初始化所有 Milvus 集合（仅执行一次）
   */
  async initAllMilvusCollections(database) {
    await this.useDatabase(database);
    await this.createUserQueryCollection();
    await this.createKnowledgeDocCollection();
    console.log('所有 Milvus 集合初始化完成');
  },

  async closeMilvusConnection() {
    try {
      // 步骤1：释放已加载的集合（关键！避免 Milvus 内存泄漏）
      const collections = [COLLECTION_NAMES.USER_QUERY, COLLECTION_NAMES.KNOWLEDGE_DOC];
      for (const collName of collections) {
        // 先检查集合是否加载，再释放
        const loadState = await milvusClient.getLoadState({ collection_name: collName });
        if (loadState.state === 'Loaded') {
          await milvusClient.releaseCollection({ collection_name: collName });
          console.log(`Milvus 集合 ${collName} 已释放`);
        }
      }

      // 步骤2：关闭 Milvus gRPC 客户端连接（SDK v2.4+ 支持）
      if (milvusClient.close) {
        await milvusClient.close();
        console.log('Milvus gRPC 连接已关闭');
      } else {
        // 低版本 SDK 无 close 方法，直接销毁客户端实例
        milvusClient.destroy();
        console.log('Milvus 客户端实例已销毁');
      }
    } catch (err) {
      console.error('Milvus 关闭失败：', err);
      process.exit(1);
    }
  },

  async deleteKnowledgeDocVecotr(docId) {
    const collName = COLLECTION_NAMES.KNOWLEDGE_DOC
    try {
      const res = await milvusClient.delete({
        collection_name: collName,
        filter: `doc_id == \"${docId}\"`
      });
      console.log(res);
      return res;
    } catch (error) {
      console.log(error);
    }

  }
}

module.exports = {
  MilvusCore
};
// 可扩展：删除向量、批量查询等方法