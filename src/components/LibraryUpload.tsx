'use client'

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Upload, FileText, Smartphone, Code, Image as ImageIcon, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function LibraryUpload() {
    const [uploading, setUploading] = useState(false);
    const router = useRouter();

    async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
        if (!e.target.files || e.target.files.length === 0) return;

        setUploading(true);
        const file = e.target.files[0];
        const supabase = createClient();

        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error('Not authenticated');

            // 1. Upload to Storage
            const fileExt = file.name.split('.').pop();
            const fileName = `${Math.random().toString(36).substring(7)}.${fileExt}`;
            const filePath = `${user.id}/${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from('library')
                .upload(filePath, file);

            if (uploadError) throw uploadError;

            // 2. Get Public URL
            const { data: { publicUrl } } = supabase.storage
                .from('library')
                .getPublicUrl(filePath);

            // 3. Insert into Database
            const { error: dbError } = await supabase
                .from('library_items')
                .insert({
                    user_id: user.id,
                    title: file.name,
                    file_url: publicUrl,
                    file_type: file.type,
                    size: file.size
                });

            if (dbError) throw dbError;

            router.refresh(); // Refresh list
        } catch (error: any) {
            alert('Error uploading file: ' + error.message);
        } finally {
            setUploading(false);
        }
    }

    return (
        <div>
            <label className="cursor-pointer inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 py-2 rounded-xl font-bold hover:from-blue-500 hover:to-indigo-500 transition-all active:scale-95 shadow-lg shadow-blue-900/20 disabled:opacity-50 disabled:cursor-not-allowed">
                {uploading ? (
                    <Loader2 size={18} className="animate-spin" />
                ) : (
                    <Upload size={18} />
                )}
                <span>{uploading ? 'Uploading...' : 'Upload Resource'}</span>
                <input
                    type="file"
                    className="hidden"
                    onChange={handleUpload}
                    disabled={uploading}
                />
            </label>
        </div>
    );
}
