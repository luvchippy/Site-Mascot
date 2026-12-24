-- 0.3.3: vector embeddings for knowledge-base retrieval (RAG).
-- 0.3.3：知识库向量检索（RAG）用的向量列。
--
-- `embedding` stores the JSON array of floats produced by the Workers AI embedding
-- model (currently @cf/baai/bge-m3, 1024 dims); `embedding_model` records which
-- model produced it so vectors from different models are never mixed.
-- `embedding` 存 Workers AI 嵌入模型（当前 @cf/baai/bge-m3，1024 维）输出的
-- JSON 浮点数组；`embedding_model` 记录生成它的模型，避免混用不同模型的向量。

ALTER TABLE chunks ADD COLUMN embedding TEXT NOT NULL DEFAULT '';
ALTER TABLE chunks ADD COLUMN embedding_model TEXT NOT NULL DEFAULT '';
