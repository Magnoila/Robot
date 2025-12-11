const { Chat } = require('../models/chat.js');
const { sequelize } = require('../database/db.js');

const ChatDAO = {
    async create(chat) {
        try {
            const result = await sequelize.transaction(async (t) => {
                return Chat.create({...chat}, 
                { transaction: t });
            });
            return result;
        } catch (error) {
            console.log(`create new chat Failed: ${error}`);
        }
    
    },
    
    async getChatList() {
        try {
            const result = await sequelize.transaction(async (t) => {
                return Chat.findAll({
                    attributes: ["chatId", "chatTitle"],
                }, {transaction: t})
            });
            return result; 
        } catch (error) {
            console.log(`Get ChatList Failed: ${error}`);
        }
    }
};

module.exports = {
    ChatDAO
};