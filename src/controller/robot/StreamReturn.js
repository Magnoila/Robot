class StreamReturn {
    constructor(id, type, content) {
        this.id = id;
        this.type = type;
        this.content = content;
    }

    toDict() {
        return {
            id: this.id,
            object: this.type,
            created: 0,
            model: "Qwen-Pro",
            choices: [
                {
                    index: 0,
                    delta: {
                        content: this.content,
                        reasoning_content: null,
                    },
                    finish_reason: null,
                }
            ],
            system_fingerprint:"",
            usage: {
                prompt_tokens: 0,
                completion_tokens: 0,
                total_tokens: 0
            }
        }
    }
};

module.exports = {
    StreamReturn
};