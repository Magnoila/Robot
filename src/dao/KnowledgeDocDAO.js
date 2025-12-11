const { sequelize } = require('../database/db.js')
const { KnowledgeDoc } = require('../models/knowledgeDoc.js');
/**
 * 知识文档数据库访问层
 */

const knowledgeDocDAO = {
    async create(knowledgeDoc) {
        try {
            const result = await sequelize.transaction(async (t) => {
                return KnowledgeDoc.create({...knowledgeDoc}, 
                { transaction: t });
            });
            return result;
        } catch (error) {
            console.log(`createKnowledgeDoc Failed: ${error}`);
        }
    
    },
    async update(knowledgeDoc) {
        try {
            const result = await sequelize.transaction(async (t) => {
                return KnowledgeDoc.update({
                        content: knowledgeDoc["content"]
                    }, 
                    {
                        where: {
                            docId: knowledgeDoc["docId"]
                        },
                        transaction: t
                    }
                );
            });
            return result;
        } catch (error) {
            console.log(`updateKnowledgeDoc Failed: ${error}`);
            throw error;
        }
    },
    async del(docId) {
        try {
            const result = await sequelize.transaction(async (t) => {
                return KnowledgeDoc.destroy({
                    where: {
                        docId: docId
                    }
                }, 
                    {transaction: t});
            });
            return result;
        } catch (error) {
            console.log("deleteKnowledgeDoc Failed");
        }
    },
    async search(docId) {
        try {
            const result = await sequelize.transaction(async (t) => {
                return KnowledgeDoc.findAll({
                    attributes: {
                        exclude: ["id"],
                    },
                    where: {
                        docId: docId
                    }
                }, {transaction: t})
            });
            return result;
        } catch (error) {
            console.log(`searchKnowledgeDoc Failed: ${error}`);
        }
    },
    async getAll(business, scene) {
        try {
            const result = await sequelize.transaction(async (t) => {
                return KnowledgeDoc.findAll({
                    attributes: ["docId", "title", ["updated_at", "updatedAt"], "status"],
                    where: {
                        business: business,
                        scene: scene
                    }
                }, {transaction: t})
            });
            return result; 
        } catch (error) {
            console.log(`getknowledgeDocList Failed: ${error}`);
        }
    },
    async updateStatus(docId, status) {
        try {
            const result = await sequelize.transaction(async (t) => {
                return KnowledgeDoc.update({
                        status: status
                    }, 
                    {
                        where: {
                            docId: docId
                        },
                        transaction: t
                    }
                );
            });
            return result;
        } catch (error) {
            console.log(`updateKnowledgeDoc Failed: ${error}`);
            throw error;
        }
    },

    async addHitCount(docId) {
        try {
            const result = await sequelize.transaction(async (t) => {
                return KnowledgeDoc.increment({
                    hitTime : 1
                },  {
                    where: {
                        docId: docId
                    }
                }, 
                {transaction: t});
            });
            return result;
        } catch (error) {
            console.log(`deleteKnowledgeDoc Failed ${error}`);
        }       
    },

    async getTop5() {
        try {
            const result = await sequelize.transaction(async (t) => {
                return KnowledgeDoc.findAll({
                    order: [
                        ['hitTime', 'DESC']
                    ],
                    limit: 5,
                    attributes: ["docId", "title", "hitTime"],
                }, {transaction: t});
            });
            return result;
        } catch (error) {
            console.log(`get Top5 docs info Faild ${error}`);
        }
    }

}    


module.exports = {
    knowledgeDocDAO: knowledgeDocDAO
};