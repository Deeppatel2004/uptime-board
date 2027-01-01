
import mongoose from "mongoose";

const checkSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["up", "down"],
      required: true,
    },
    ms: {
      type: Number,
      required: true,
      min: 0,
    },
    error: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

// Automatically expire check records after 30 days
checkSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: 30 * 24 * 60 * 60 },
);

export const Check = mongoose.model("Check", checkSchema);
