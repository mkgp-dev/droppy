import prisma from "../config/prisma";
import { deleteFromSupabase } from "./storage";

export async function deleteFolderDeep(folderId: string, ownerId: string) {
    const folders = await prisma.$queryRaw<{ id: string }[]>`
    WITH RECURSIVE tree AS (
      SELECT id FROM "Folder" WHERE id = ${folderId} AND "ownerId" = ${ownerId}
      UNION ALL
      SELECT f.id FROM "Folder" f JOIN tree t ON f."parentId" = t.id
    )
    SELECT id FROM tree;
    `;
    const folderIds = folders.map(f => f.id);

    const files = await prisma.file.findMany({
        where: { folderId: { in: folderIds } },
        select: { storagePath: true },
    });
    const paths = files.map(f => f.storagePath);

    if (paths.length) await deleteFromSupabase(paths);

    await prisma.$transaction([
        prisma.shareLink.deleteMany({ where: { folderId: { in: folderIds } } }),
        prisma.file.deleteMany({ where: { folderId: { in: folderIds } } }),
        prisma.folder.deleteMany({ where: { id: { in: folderIds }, ownerId } }),
    ]);
}