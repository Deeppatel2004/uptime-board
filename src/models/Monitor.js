import mongoose from "mongoose";

const monitorSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: true,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
);

monitorSchema.index({ url: 1 }, { unique: true });

export const Monitor = mongoose.model("Monitor", monitorSchema);