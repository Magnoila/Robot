require('dotenv').config()
const express = require('express');
const cors = require('cors');
const { knowledgeRouter } = require('./src/controller/knowledge/KnowledgeRouter.js');
const { RobotRouter } = require('./src/controller/robot/RobotRouter.js');
const { sequelize } = require('./src/database/db.js');
const { MilvusCore } = require('./src/dao/MilvusCore.js');
const { ConnectionManager } = require('./src/manager/CollectionManager.js');
const app = express();

app.use(express.json());
app.use(express.urlencoded({extended: false}));
app.use(cors());
app.use('/knowledge', knowledgeRouter);
app.use('/robot', RobotRouter);

MilvusCore.initAllMilvusCollections("new_test2");

app.use((err, req, res, next) => {
    console.log(err);
    res.send(`Error: ${err}`);
});

app.listen('80', () => {
    console.log("The server has been started up!");
});

if (process.env.sync) {
    // tableSync({force: true});
    // MilvusCore.initAllMilvusCollections("new_test2");
}

// async function tableSync(option) {
//     await sequelize.sync(option);
// }
const connectionMananger = new ConnectionManager();