
/**
 * 知识文档 CRUD 接口文件
 * CreateTime: 2025/11/25
 * UpdateTime: 2025/11/25
 * 
 * Author: Sunumbrella 
 */


const express = require('express');
const multer = require('multer');
const { Result } = require('../../result/result.js');
const path = require('path');
const upload = multer({dest: path.join(__dirname, "../", "../", "files")});
const { KnowledgeDocService } = require('../../service/KnowledgeDocService.js'); 

const knowledgeRouter = express.Router();

/**
 * 获取知识文档
 */
knowledgeRouter.get("/getDoc", async (req, res) => {
    if (req.query['docId'] === undefined) {
        res.send("docId can't be empty");
    }
    knowledgeDoc = await KnowledgeDocService.search(req.query['docId']);
    res.send(JSON.stringify(new Result().success("", knowledgeDoc)));
});

/**
 * 上传知识文档，一共有两种方式
 * 1. 上传普通文件
 * 2. 上传 pdf 文件
 * 
 * 对于上传 pdf 文件需要进行解析为纯文本
 */
knowledgeRouter.post("/addDoc", upload.single("file"), async (req, res) => {
    knowledgeId = await KnowledgeDocService.create(req.body, req.file);
    res.send(new Result().success("Create New knowledgeDoc!", knowledgeId));
});

/**
 * 删除知识文档
 */
knowledgeRouter.delete("/delDoc", async (req, res) => {
    KnowledgeDocService.del(req.body["docId"]);
    res.send(new Result().success("Delete the Existed knowledgeDoc", null));
});


/**
 * 修改知识文档
 * 
 * 1. 使用普通文档内容进行覆盖
 * 2. 使用 pdf 文档进行覆盖
 */
knowledgeRouter.put("/modifyDoc", upload.single("file"), async (req, res) => {
    KnowledgeDocService.update(req.body, req.file);
    res.send(new Result().success("Update the content of the Existed knowledgeDoc", null));
});


/**
 * 返回对应业务和场景下面的所有知识文档
 */
knowledgeRouter.get("/getAllDoc", async (req, res) => {
    const knowledgeDocList = await KnowledgeDocService.getAll(req.query["business"], req.query["scene"]);
    res.send(JSON.stringify(new Result().success("Get the knowledgeDoc list", knowledgeDocList)));
}),

/**
 * 修改文档状态
 */
knowledgeRouter.put("/updateStatus", async (req, res) => {
    const ret = await KnowledgeDocService.updateStatus(req.body["docId"], req.body["status"]);
    res.send(JSON.stringify(new Result().success("Update the knowledgeDoc status", "")));
});

module.exports = {
    knowledgeRouter: knowledgeRouter
};