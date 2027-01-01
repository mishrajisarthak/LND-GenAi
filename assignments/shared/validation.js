export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
export function text(value, name, max = 10000) {
  if (typeof value !== "string" || !value.trim() || value.length > max)
    throw new HttpError(400, `${name} must contain 1–${max} characters.`);
  return value.trim();
}
export function objectId(value) {
  if (typeof value !== "string" || !/^[a-f\d]{24}$/i.test(value))
    throw new HttpError(400, "Invalid MongoDB ID.");
  return value;
}
export function conversationId(value) {
  if (typeof value !== "string" || !/^[a-z\d_-]{1,100}$/i.test(value))
    throw new HttpError(
      400,
      "Conversation ID must be 1–100 letters, digits, hyphens or underscores.",
    );
  return value;
}
export function topics(value) {
  if (!Array.isArray(value) || !value.length || value.length > 30)
    throw new HttpError(400, "Provide 1–30 topics.");
  return value.map((v) => text(v, "Topic", 120));
}
export function level(value) {
  if (!["Beginner", "Intermediate", "Advanced"].includes(value))
    throw new HttpError(400, "Choose Beginner, Intermediate or Advanced.");
  return value;
}
export async function required(model, id) {
  const record = await model.findById(objectId(id)).lean();
  if (!record) throw new HttpError(404, "Record not found.");
  return record;
}
export function errorHandler(error, req, res, next) {
  const status =
    error.status ||
    (["ValidationError", "CastError"].includes(error.name)
      ? 400
      : error.code === 11000
        ? 409
        : 500);
  res
    .status(status)
    .json({
      error:
        status === 500
          ? "Database or server operation failed. Please retry."
          : status === 413
            ? "Request body is too large."
            : error.message,
    });
}
