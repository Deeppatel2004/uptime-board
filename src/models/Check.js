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

export const Check = mongoose.model("Check", checkSchema);