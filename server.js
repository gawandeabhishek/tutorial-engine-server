require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const Embedding = require("./models/embedding.js");

const app = express();
const PORT = 8080;

app.use(cors());
app.use(express.json());

function cosineSimilarity(a, b) {
  let dot = 0;
  let magA = 0;
  let magB = 0;

  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }

  if (magA === 0 || magB === 0) return 0;

  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

app.post("/insert", async (req, res) => {
  try {
    const { tour, description, ai_steps, embedding } = req.body;

    if (!Array.isArray(embedding)) {
      return res.status(400).json({ error: "Embedding missing or invalid" });
    }

    const doc = await Embedding.create({
      docId: tour,
      description,
      ai_steps,
      embedding,
    });

    res.json({ success: true, mongoId: doc._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/search", async (req, res) => {
  try {
    const { queryEmbedding, minSimilarity = 0.5, limit = 1 } = req.body;

    if (!Array.isArray(queryEmbedding)) {
      return res
        .status(400)
        .json({ error: "queryEmbedding missing or invalid" });
    }

    const docs = await Embedding.find(
      {},
      { docId: 1, embedding: 1, description: 1, ai_steps: 1, _id: 0 }
    );

    const doc = docs
      .map((doc) => {
        if (doc.embedding.length !== queryEmbedding.length) return null;

        const similarity = cosineSimilarity(doc.embedding, queryEmbedding);

        return {
          docId: doc.docId,
          description: doc.description,
          ai_steps: doc.ai_steps,
          similarity,
        };
      })
      .filter(Boolean)
      .filter((item) => item.similarity > minSimilarity)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, limit)
      .map((item) => ({
        tour: item.docId,
        desc: item.description,
        ai_steps: item.ai_steps,
      }));

    console.log(doc);

    res.json(doc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

mongoose
  .connect(process.env.MONGO_URL)
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.error(err));

app.listen(PORT, () => {
  console.log(`Server started on port ${PORT}`);
});
