const { QueryStats } = require('../models/QueryStats.js');
const { sequelize } = require('../database/db.js');
const { Op } = require('sequelize');

const QueryStatsDAO = {
    async create(queryStats) {
        try {
            const result = await sequelize.transaction(async (t) => {
                return QueryStats.create({
                    chatContentId: queryStats[0],
                    hit: queryStats[1],
                    hitParent: queryStats[2],
                    count: queryStats[3],
                    countParent: queryStats[4]
                }, 
                { transaction: t });
            });
            return result;
        } catch (error) {
            console.log(`create QueryStats Failed: ${error}`);
        }
    
    },

    async getZeroHit() {
        try {
            const result = await sequelize.transaction(async (t) => {
                return QueryStats.findAll({
                    attributes: ['chatContentId', 'hit'],
                    where: {
                        hit: {[Op.gt]: 0}
                    }
                }, { transaction: t }) 
            });
            return result;
        } catch (error) {
            console.log(`get ZeroHit query ids Failed: ${error}`);
        }
    },

    async getTop10CountQuery() {
        try {
            const result = await sequelize.transaction(async (t) => {
                return QueryStats.findAll({
                    attributes: ['chatContentId', 'count'],
                    where: {
                        count: {[Op.gt]: 0}
                    },
                    order: [['count', 'DESC']],
                    limit: 10
                }, { transaction: t }) 
            });
            return result;
        } catch (error) {
            console.log(`get ZeroHit query ids Failed: ${error}`);
        }   
    },

    async addHit(chatContentId) {
        try {
            
            const result = await sequelize.transaction(async (t) => {
                return QueryStats.increment('hit', {by: 1, where: {chatContentId}}, { transaction: t }) 
            });
            return result;
        } catch (error) {
            console.log(`add hit Failed: ${error}`);
        }       
    },

    async addCount(chatContentId) {
        try {
            
            const result = await sequelize.transaction(async (t) => {
                return QueryStats.increment('count', {by: 1, where: {chatContentId}}, { transaction: t }) 
            });
            return result;
        } catch (error) {
            console.log(`add count Failed: ${error}`);
        }       
    },

    async getQueryStatsById(chatContentId) {
        try {
            const result = await sequelize.transaction(async (t) => {
                return QueryStats.findAll({
                    where: {
                        chatContentId
                    }
                }, {transaction: t});
            });
            return result;
        } catch (error) {
            console.log(`get queryStats by id Failed: ${error}`);
        }
    }
}


module.exports = {
    QueryStatsDAO
}