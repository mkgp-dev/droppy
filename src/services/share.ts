import prisma from "../config/prisma";

export function sevenDaysFromNow() {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d;
}

export async function getOrCreateShareLink(params: { folderId?: string; fileId?: string }) {
    const existing = await prisma.shareLink.findFirst({
        where: { ...params, expiresAt: { gt: new Date() } },
        orderBy: { createdAt: "desc" },
    });
    if (existing) return existing;

    return prisma.shareLink.create({
        data: { ...params, expiresAt: sevenDaysFromNow() },
    });
}