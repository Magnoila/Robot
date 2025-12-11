const { QueryStatsDAO } = require('../dao/QueryStatsDAO');

const QueryStatsService = {
    async create(chatContentId, hit, hitParent, count, countParent) {
        const queryStats = [chatContentId, hit, hitParent, count, countParent];        
        QueryStatsDAO.create(queryStats);
    },

    async getZeroHit() {
        const zeroHit = await QueryStatsDAO.getZeroHit();
        return zeroHit;
    },

    async getCount() {
        const count = await QueryStatsDAO.getTop10CountQuery();
        return count;
    },

    async addHit(chatContentId) {
        const res = await QueryStatsDAO.addHit(chatContentId);
        return res;
    },

    async addCount(chatContentId) {
        const res = await QueryStatsDAO.addCount(chatContentId);
        return res;
    },

    async getQueryStatsById(chatContentId) {
        const res = await QueryStatsDAO.getQueryStatsById(chatContentId);
        return res;
    },
    
    async getParent(chatContentId) {
        const queryStats = await this.getQueryStatsById(chatContentId);
        if (queryStats[0]["count"]) {
            return chatContentId;
        }
        const parentQueryStats = await this.getQueryStatsById(queryStats[0]["countParent"]);
        return parentQueryStats[0]["chatContentId"];
    }
}

module.exports = {
    QueryStatsService
}