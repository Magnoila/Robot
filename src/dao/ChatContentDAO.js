const { ChatContent } = require('../models/chatContent.js');
const { sequelize } = require('../database/db.js');
const ChatContentDAO = {
    async create(chatContent) {
        try {
            const result = await sequelize.transaction(async (t) => {
                return ChatContent.create({...chatContent}, 
                { transaction: t });
            });
            return result;
        } catch (error) {
            console.log(`create new ChatContent Failed: ${error}`);
        }
    },

    async getLastOrder(chatId) {
        try {
            const result = await sequelize.transaction(async (t) => {
                return ChatContent.max('messageOrder', {
                    where: {
                        chatId: chatId
                    }
                },
                { transaction: t });
            });
            return result;
        } catch (error) {
            console.log(`Search the LastOrder Failed: ${error}`);
        }
    },

    async getChatContentByChatId(chatId) {
        try {
            const result = await sequelize.transaction(async (t) => {
                return ChatContent.findAll({
                    where: {
                        chatId: chatId
                    },
                    attributes: {
                        exclude: ["id", "deletedAt", "created_at", "updated_at"],
                    }
                },
                { transaction: t });
            });
            return result;
        } catch (error) {
            console.log(`get the ChatContent Failed: ${error}`);
        }    
    },

    async getZeroHitQuery(zeroHitIds) {
        try {
            const result = await sequelize.transaction(async (t) => {
                return ChatContent.findAll({
                    where: {
                        role: "user",
                        chatContentId: zeroHitIds
                    },
                    attributes: ["content", "created_at"]
                },
                { transaction: t });
            });
            return result;
        } catch (error) {
            console.log(`get the ZeroHitQuery Failed: ${error}`);
        }    
    },

    async getAllQuery() {
        try {
            const result = await sequelize.transaction(async (t) => {
                return ChatContent.findAll({
                    where: {
                        role: "user"
                    },
                    attributes: ["content"]
                },
                { transaction: t });
            });
            return result;
        } catch (error) {
            console.log(`get the All Query Failed: ${error}`);
        }    
    },

    async getQueryByIds(zeroHitIds) {
        try {
            const result = await sequelize.transaction(async (t) => {
                return ChatContent.findAll({
                    where: {
                        role: "user",
                        chatContentId: zeroHitIds
                    },
                    attributes: ["content", "created_at"]
                },
                { transaction: t });
            });
            return result;
        } catch (error) {
            console.log(`get the All Query Failed: ${error}`);
        }    
    },

    async getTop10CountQuery(queryIds) {
        try {
            const result = await sequelize.transaction(async (t) => {
                return ChatContent.findAll({
                    where: {
                        role: "user",
                        chatContentId: queryIds
                    },
                    attributes: ["content"]
                },
                { transaction: t });
            });
            return result;
        } catch (error) {
            console.log(`get the top10 count Query Failed: ${error}`);
        }          
    }


};

module.exports = {
    ChatContentDAO
};