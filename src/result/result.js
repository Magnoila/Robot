/**
 * Response 返回格式
 */

class Result {
    success(message, data) {
        this.code = 200;
        this.message = message;
        this.data = data;
        this.ok = true;
        return this.toDict();
    }

    fail(code, message, data) {
        this.code = code;
        this.message = message;
        this.data = data;
        this.ok = false;
        return this.toDict();
    }

    toDict() {
        return {
            code: this.code,
            message: this.message,
            data: this.data,
            ok: this.ok
        }
    }
}

module.exports = {
    Result: Result
}