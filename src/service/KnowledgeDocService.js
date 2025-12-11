const { knowledgeDocDAO } = require('../dao/KnowledgeDocDAO.js');
const { MilvusService } = require('../service/MilvusService.js');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { PDFParse } = require('pdf-parse');

const filePrefix = path.join(__dirname, "../", "files");

function renameFile(file) {
    const newFileName = crypto.randomUUID();
    const oldFileName = file.originalname;
    const oldfilePath = path.join(filePrefix, "/", file.filename)
    const ext = oldFileName.split('.').at(-1);
    const newFilePath = path.join(filePrefix, newFileName + '.' + ext);

    try {
        fs.renameSync(oldfilePath, newFilePath);
        console.log("rename successfully");
    } catch (error) {
        console.log(`rename error: ${error}`);
    }

    return newFilePath;
}

// 上传文档处理逻辑
async function handleFile(file) {
    const ext = file.originalname.split('.').at(-1);
    switch (ext) {
        case "txt":
            return await readTXT(file);
        case "pdf":
            return await readPDF(file);
    }
}

async function readTXT(file) {
    const filePath = file.path;
    try {
        const fileData = fs.readFileSync(filePath, 'utf-8');
        return fileData;
    } catch (error) {
        console.log(`read file ${error}`);
        throw error;
    }
}


async function readPDF(file) {
    const filePath = file.path;
    const parser = new PDFParse({url: filePath});
    try {
        const fileData = await parser.getText();
        return clean(fileData.text);
    } catch (error) {
        console.log(`Parse PDF error: ${error.substr(0, 100)}`);
        throw error;
    }
}

function clean(pdfContent) {
    const regex = /-- \d+ of \d+ --\n/g;
    return pdfContent.replace(regex, '');
}

const KnowledgeDocService = {
    async create(text, file) {
        let fileContent = undefined;
        if (file) {
            fileContent = await handleFile(file);
        }
        text["docId"] = crypto.randomUUID();
        const knowledgeDoc = {
            ...text,
        }
        if (fileContent) knowledgeDoc['content'] = fileContent;
        MilvusService.insertKnowledgeDoc(knowledgeDoc);
        await knowledgeDocDAO.create(knowledgeDoc);
        return {"docId": text["docId"]};
    },

    async update(text, file) {
        let fileContent = undefined;
        if (file) {
            fileContent = await handleFile(file);
        }

        const knowledgeDoc = {
            ...text,
        }
        const docList = await this.search(text['docId']);
        if (docList.length === 0) return;
        const doc = docList[0];
        doc.content = text['content'] || fileContent; 
        MilvusService.updateKnowledgeDoc(doc);
        if (fileContent) knowledgeDoc['content'] = fileContent;
        return await knowledgeDocDAO.update(knowledgeDoc);
    },

    async del(docId) {
        MilvusService.deleteKnowledgeDoc(docId);
        return await knowledgeDocDAO.del(docId);
    },

    async search(docId) {
        return await knowledgeDocDAO.search(docId);
    },

    async getAll(business, scene) {
        return await knowledgeDocDAO.getAll(business, scene);
    },

    async updateStatus(docId, status) {
        return await knowledgeDocDAO.updateStatus(docId, status);
    },

    async addHitCount(docId) {
        return await knowledgeDocDAO.addHitCount(docId);
    },

    async getTop5Docs() {
        return await knowledgeDocDAO.getTop5();
    },
};


module.exports = {
    KnowledgeDocService: KnowledgeDocService
};