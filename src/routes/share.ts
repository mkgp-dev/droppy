import { Router } from "express";
import prisma from "../config/prisma";
import { ensureAuth } from "../middleware/auth";
import { getOrCreateShareLink } from "../services/share";

const router = Router();

router.post("/folder/:folderId", ensureAuth, async (req, res) => {
    const folder = await prisma.folder.findUnique({ where: { id: req.params.folderId } });
    if (!folder || folder.ownerId !== req.user!.id) return res.sendStatus(404);
    const link = await getOrCreateShareLink({ folderId: folder.id });
    res.render("share/show", { link, req });
});

router.post("/file/:fileId", ensureAuth, async (req, res) => {
    const file = await prisma.file.findUnique({ where: { id: req.params.fileId } });
    if (!file || file.ownerId !== req.user!.id) return res.sendStatus(404);
    const link = await getOrCreateShareLink({ fileId: file.id });
    res.render("share/show", { link, req });
});

router.get("/:linkId/file/:fileId", async (req, res) => {
    const { linkId, fileId } = req.params;
    const link = await prisma.shareLink.findUnique({
        where: { id: linkId },
        include: { file: true },
    });
    if (!link || link.expiresAt < new Date()) return res.status(410).send("Link expired");
    if (!link.file || link.file.id !== fileId) return res.status(404).send("Not found");
    return res.render("files/show", { file: link.file, publicView: true, shareLinkId: linkId });
});

router.get("/:linkId/file/:fileId/download", async (req, res) => {
    const { linkId, fileId } = req.params;
    const link = await prisma.shareLink.findUnique({
        where: { id: linkId },
        include: { file: true },
    });
    if (!link || link.expiresAt < new Date()) return res.status(410).send("Link expired");
    if (!link.file || link.file.id !== fileId) return res.status(404).send("Not found");
    return res.redirect(link.file.storageUrl);
});

router.get("/:linkId/download", async (req, res) => {
    const link = await prisma.shareLink.findUnique({
        where: { id: req.params.linkId },
        include: { file: true },
    });
    if (!link || link.expiresAt < new Date()) return res.status(410).send("Link expired");
    if (!link.file) return res.status(404).send("Not found");
    return res.redirect(link.file.storageUrl);
});

router.get("/:linkId", async (req, res) => {
    const link = await prisma.shareLink.findUnique({
        where: { id: req.params.linkId },
        include: {
            folder: { include: { files: true, children: true } },
            file: true,
        },
    });
    if (!link || link.expiresAt < new Date()) return res.status(410).send("Link expired");

    if (link.folder) return res.render("folders/show", { folder: link.folder, publicView: true, shareLinkId: link.id });
    if (link.file) return res.render("files/show", { file: link.file, publicView: true, shareLinkId: link.id });
    return res.status(404).send("Not found");
});

async function isDescendantFolder(rootId: string, targetId: string) {
    const rows = await prisma.$queryRaw<{ id: string }[]>`
    WITH RECURSIVE tree AS (
      SELECT id FROM "Folder" WHERE id = ${rootId}
      UNION ALL
      SELECT f.id FROM "Folder" f JOIN tree t ON f."parentId" = t.id
    )
    SELECT id FROM tree WHERE id = ${targetId};
    `;
    return rows.length > 0;
}

router.get("/:linkId/folder/:folderId", async (req, res) => {
    const { linkId, folderId } = req.params;
    const link = await prisma.shareLink.findUnique({ where: { id: linkId } });
    if (!link || link.expiresAt < new Date() || !link.folderId) return res.status(410).send("Link expired");
    const allowed = await isDescendantFolder(link.folderId, folderId);
    if (!allowed) return res.status(404).send("Not found");

    const folder = await prisma.folder.findUnique({
        where: { id: folderId },
        include: { files: true, children: true },
    });
    if (!folder) return res.status(404).send("Not found");

    return res.render("folders/show", { folder, publicView: true, shareLinkId: linkId });
});

router.get("/:linkId/folder/:folderId/file/:fileId", async (req, res) => {
    const { linkId, folderId, fileId } = req.params;
    const link = await prisma.shareLink.findUnique({ where: { id: linkId } });
    if (!link || link.expiresAt < new Date() || !link.folderId) return res.status(410).send("Link expired");
    const allowed = await isDescendantFolder(link.folderId, folderId);
    if (!allowed) return res.status(404).send("Not found");

    const file = await prisma.file.findFirst({ where: { id: fileId, folderId } });
    if (!file) return res.status(404).send("Not found");

    return res.render("files/show", { file, publicView: true, shareLinkId: linkId });
});

router.get("/:linkId/folder/:folderId/file/:fileId/download", async (req, res) => {
    const { linkId, folderId, fileId } = req.params;
    const link = await prisma.shareLink.findUnique({ where: { id: linkId } });
    if (!link || link.expiresAt < new Date() || !link.folderId) return res.status(410).send("Link expired");
    const allowed = await isDescendantFolder(link.folderId, folderId);
    if (!allowed) return res.status(404).send("Not found");

    const file = await prisma.file.findFirst({ where: { id: fileId, folderId } });
    if (!file) return res.status(404).send("Not found");

    return res.redirect(file.storageUrl);
});

export default router;