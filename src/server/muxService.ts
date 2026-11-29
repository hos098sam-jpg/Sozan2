import axios from 'axios';
import fs from 'fs';
import path from 'path';

// Mux permanent credentials from dashboard.mux.com
const MUX_TOKEN_ID = process.env.MUX_TOKEN_ID || '69877ba9-cdb6-417e-8b7d-9ae8b0ddec99';
const MUX_TOKEN_SECRET = process.env.MUX_TOKEN_SECRET || 'U0z0j2c8kHAkVNns3EbwyYCbvALOYt64c9ygFnaJz9UT3L5cjY+NwIPEf/+CwYHnu0660ahtCkP';

const MUX_API_BASE = 'https://api.mux.com/video/v1';

function getMuxAuthHeader(): string {
  const auth = Buffer.from(`${MUX_TOKEN_ID}:${MUX_TOKEN_SECRET}`).toString('base64');
  return `Basic ${auth}`;
}

export interface MuxDirectUploadResult {
  success: boolean;
  uploadId: string;
  uploadUrl: string;
  assetId?: string;
}

export interface MuxAssetInfo {
  id: string;
  status: 'preparing' | 'ready' | 'errored';
  playbackId?: string;
  playbackUrl?: string;
  duration?: number;
  aspectRatio?: string;
  resolutionTier?: string;
}

/**
 * Creates a direct upload URL on Mux for uploading from browser or server
 */
export async function createMuxDirectUpload(title?: string): Promise<MuxDirectUploadResult> {
  const response = await axios.post(
    `${MUX_API_BASE}/uploads`,
    {
      new_asset_settings: {
        playback_policy: ['public'],
        passthrough: title ? JSON.stringify({ title }) : undefined,
      },
      cors_origin: '*',
    },
    {
      headers: {
        Authorization: getMuxAuthHeader(),
        'Content-Type': 'application/json',
      },
      timeout: 15000,
    }
  );

  const data = response.data?.data;
  if (!data || !data.id || !data.url) {
    throw new Error('فشل إنشاء جلسة الرفع على Mux.');
  }

  return {
    success: true,
    uploadId: data.id,
    uploadUrl: data.url,
    assetId: data.asset_id,
  };
}

/**
 * Gets the upload status and associated asset
 */
export async function getMuxUploadStatus(uploadId: string): Promise<{
  success: boolean;
  status: string;
  assetId?: string;
  playbackId?: string;
  playbackUrl?: string;
  error?: string;
}> {
  try {
    const res = await axios.get(`${MUX_API_BASE}/uploads/${encodeURIComponent(uploadId)}`, {
      headers: {
        Authorization: getMuxAuthHeader(),
      },
      timeout: 12000,
    });

    const data = res.data?.data;
    if (!data) {
      return { success: false, status: 'unknown', error: 'لم يتم العثور على جلسة الرفع' };
    }

    const assetId = data.asset_id;
    if (!assetId) {
      return {
        success: true,
        status: data.status || 'waiting',
      };
    }

    // Asset has been created, get playback id
    const asset = await getMuxAsset(assetId);
    return {
      success: true,
      status: asset.status || data.status,
      assetId,
      playbackId: asset.playbackId,
      playbackUrl: asset.playbackUrl,
    };
  } catch (err: any) {
    return {
      success: false,
      status: 'error',
      error: err?.response?.data?.error?.message || err?.message || 'خطأ في التحقق من حالة الرفع',
    };
  }
}

/**
 * Retrieves asset details including public playback ID and stream URL
 */
export async function getMuxAsset(assetId: string): Promise<MuxAssetInfo> {
  const res = await axios.get(`${MUX_API_BASE}/assets/${encodeURIComponent(assetId)}`, {
    headers: {
      Authorization: getMuxAuthHeader(),
    },
    timeout: 12000,
  });

  const asset = res.data?.data;
  if (!asset) {
    throw new Error('لم يتم العثور على الفيديو في Mux.');
  }

  const publicPlayback = asset.playback_ids?.find((p: any) => p.policy === 'public') || asset.playback_ids?.[0];
  const playbackId = publicPlayback?.id;
  const playbackUrl = playbackId ? `https://stream.mux.com/${playbackId}.m3u8` : undefined;

  return {
    id: asset.id,
    status: asset.status,
    playbackId,
    playbackUrl,
    duration: typeof asset.duration === 'number' ? asset.duration : undefined,
    aspectRatio: asset.aspect_ratio,
    resolutionTier: asset.resolution_tier,
  };
}

/**
 * Uploads a local video file buffer to Mux directly from server
 */
export async function uploadLocalFileToMux(filePath: string, title?: string): Promise<{
  success: boolean;
  assetId: string;
  playbackId: string;
  playbackUrl: string;
  duration?: number;
}> {
  if (!fs.existsSync(filePath)) {
    throw new Error('ملف الفيديو غير موجود على السيرفر.');
  }

  const stat = fs.statSync(filePath);
  const directUpload = await createMuxDirectUpload(title);

  // Read file stream and PUT to direct upload URL
  const fileStream = fs.createReadStream(filePath);
  await axios.put(directUpload.uploadUrl, fileStream, {
    headers: {
      'Content-Type': 'video/mp4',
      'Content-Length': stat.size,
    },
    maxBodyLength: Infinity,
    maxContentLength: Infinity,
    timeout: 300000, // 5 minutes
  });

  // Poll for asset creation and playback ID
  let assetId = '';
  let playbackId = '';
  let playbackUrl = '';
  let duration: number | undefined;

  for (let attempt = 0; attempt < 40; attempt++) {
    await new Promise((r) => setTimeout(r, 2000));
    const status = await getMuxUploadStatus(directUpload.uploadId);
    if (status.assetId) {
      assetId = status.assetId;
      if (status.playbackId && status.playbackUrl) {
        playbackId = status.playbackId;
        playbackUrl = status.playbackUrl;
        break;
      }
    }
  }

  if (!playbackUrl && assetId) {
    const asset = await getMuxAsset(assetId);
    if (asset.playbackId && asset.playbackUrl) {
      playbackId = asset.playbackId;
      playbackUrl = asset.playbackUrl;
      duration = asset.duration;
    }
  }

  if (!playbackUrl) {
    throw new Error('تم رفع الفيديو إلى Mux بنجاح، جاري استخراج رابط التشغيل...');
  }

  return {
    success: true,
    assetId,
    playbackId,
    playbackUrl,
    duration,
  };
}
