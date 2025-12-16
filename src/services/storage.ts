import "dotenv/config";
import { supabase } from "../config/supabase";

export async function uploadBufferToSupabase(buffer: Buffer, remotePath: string, mimeType: string) {
    const { data, error } = await supabase.storage
        .from(process.env.SUPABASE_BUCKET!)
        .upload(remotePath, buffer, { contentType: mimeType, upsert: false });
    if (error) throw error;
    const { data: publicData } = supabase.storage.from(process.env.SUPABASE_BUCKET!).getPublicUrl(remotePath);
    return { path: data.path, url: publicData.publicUrl };
}

export async function deleteFromSupabase(paths: string[]) {
    if (!paths.length) return;
    const { error } = await supabase.storage.from(process.env.SUPABASE_BUCKET!).remove(paths);
    if (error) throw error;
}