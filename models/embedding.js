const mongoose = require("mongoose");

const EmbeddingSchema = new mongoose.Schema({
  docId: {
    type: Number,
    required: true,
    index: true,
  },
  description: {
    type: String,
    required: true,
  },
  ai_steps: {
    type: String,
    required: true,
  },
  embedding: {
    type: [Number],
    required: true,
  },
});

module.exports = mongoose.model("Embedding", EmbeddingSchema);
