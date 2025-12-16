import { Router } from "express";
import prisma from "../config/prisma";
import { ensureAuth } from "../middleware/auth";
import { upload } from "../middleware/multer";
import { uploadBufferToSupabase, deleteFromSupabase } from "../services/storage";
import { nanoid } from "nanoid";

const router = Router();

router.use(ensureAuth);

router.post("/upload", upload.single("file"), async (req, res, next) => {
    try {
        if (!req.file) return res.status(400).send("No file");
        const folderId = req.body.folderId || null;
        const supaPath = `${req.user!.id}/${folderId ?? "root"}/${nanoid()}-${req.file.originalname}`;
        const { url } = await uploadBufferToSupabase(req.file.buffer, supaPath, req.file.mimetype);

        await prisma.file.create({
            data: {
                name: req.file.originalname,
                mimeType: req.file.mimetype,
                size: req.file.size,
                folderId,
                ownerId: req.user!.id,
                storagePath: supaPath,
                storageUrl: url,
            },
        });
        res.redirect(folderId ? `/folders/${folderId}` : "/folders");
    } catch (err) {
        next(err);
    }
});

router.post("/:id/delete", async (req, res) => {
    const file = await prisma.file.findUnique({ where: { id: req.params.id } });
    if (!file || file.ownerId !== req.user!.id) return res.sendStatus(404);
    await deleteFromSupabase([file.storagePath]);
    await prisma.shareLink.deleteMany({ where: { fileId: file.id } });
    await prisma.file.delete({ where: { id: file.id } });
    res.redirect("/folders");
});

router.get("/:id", async (req, res) => {
    const file = await prisma.file.findUnique({ where: { id: req.params.id } });
    if (!file || file.ownerId !== req.user!.id) return res.sendStatus(404);
    res.render("files/show", { file, publicView: false });
});

router.get("/:id/download", async (req, res) => {
    const file = await prisma.file.findUnique({ where: { id: req.params.id } });
    if (!file || file.ownerId !== req.user!.id) return res.sendStatus(404);
    res.redirect(file.storageUrl);
});

export default router;