import { Router, Request, Response } from "express";
import prisma from "../config/prisma";
import { ensureAuth } from "../middleware/auth";
import { folderValidator } from "../middleware/validation";
import { validationResult } from "express-validator";
import { deleteFolderDeep } from "../services/folder";

const router = Router();

router.use(ensureAuth);

router.get("/", async (req, res) => {
    const folders = await prisma.folder.findMany({
        where: { ownerId: req.user!.id, parentId: null },
        include: { children: true, files: true },
    });
    res.render("folders/index", { folders, publicView: false });
});

router.post("/", folderValidator, async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).redirect("/folders");
    const { name, parentId } = req.body;
    await prisma.folder.create({ data: { name, ownerId: req.user!.id, parentId: parentId || null } });
    res.redirect("/folders");
});

router.get("/:id", async (req, res) => {
    const folder = await prisma.folder.findUnique({
        where: { id: req.params.id },
        include: { files: true, children: true },
    });
    if (!folder || folder.ownerId !== req.user!.id) return res.sendStatus(404);
    res.render("folders/show", { folder, publicView: false });
});

router.post("/:id/delete", async (req, res) => {
    const folder = await prisma.folder.findUnique({ where: { id: req.params.id } });
    if (!folder || folder.ownerId !== req.user!.id) return res.sendStatus(404);
    await deleteFolderDeep(folder.id, req.user!.id);
    res.redirect("/folders");
});

export default router;