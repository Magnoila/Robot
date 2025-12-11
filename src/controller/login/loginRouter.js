const express = require('express');

const loginRouter = express.Router();

loginRouter.get('/:id/:x', (req, res) => {
    const params = req.params;
    const query = req.query;
    res.send({"params": params, "query": query});
});



module.exports = {
    loginRouter: loginRouter
};