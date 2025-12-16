import "dotenv/config";
import multer from "multer";

const maxFileSize = Number(process.env.MAX_FILE_SIZE_BYTES ?? 10 * 1024 * 1024);
const allowedMimeTypes = (process.env.ALLOWED_MIME_TYPES ?? "")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);

export const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxFileSize },
    fileFilter: (_req, file, cb) => {
        if (!allowedMimeTypes.length) return cb(null, true);
        if (allowedMimeTypes.includes(file.mimetype)) return cb(null, true);
        return cb(new Error("Invalid file type"));
    },
});