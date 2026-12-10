const { randomUUID } = require('node:crypto');
const { v2: cloudinary } = require('cloudinary');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const requestTimeout = 12_000;

if (env.cloudinaryConfigured) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

function assertConfigured() {
  if (!env.cloudinaryConfigured) {
    throw new AppError(503, 'Video storage is not configured. Set the CLOUDINARY_* environment variables.', 'CLOUDINARY_NOT_CONFIGURED');
  }
}

/** Signs a direct-to-Cloudinary upload. The API secret never leaves the server. */
function createUploadSignature() {
  assertConfigured();
  const paramsToSign = {
    timestamp: Math.floor(Date.now() / 1000),
    public_id: `${env.CLOUDINARY_FOLDER}/${randomUUID()}`,
    allowed_formats: env.videoAllowedFormats.join(','),
    overwrite: 'false',
    type: 'upload',
  };
  const signature = cloudinary.utils.api_sign_request(paramsToSign, env.CLOUDINARY_API_SECRET);
  return {
    signature, params: paramsToSign,
    apiKey: env.CLOUDINARY_API_KEY,
    uploadUrl: `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/video/upload`,
    maxBytes: env.videoMaxBytes,
  };
}

const thumbnailFor = (publicId, cloud = env.CLOUDINARY_CLOUD_NAME) =>
  `https://res.cloudinary.com/${cloud}/video/upload/so_2,w_640,h_360,c_fill/${publicId}.jpg`;

/**
 * Confirms an uploaded asset really exists in our Cloudinary account and respects our limits.
 * Returns trusted metadata read from Cloudinary (not from the client).
 */
async function inspectUploadedVideo(publicId) {
  assertConfigured();
  if (!publicId.startsWith(`${env.CLOUDINARY_FOLDER}/`)) {
    throw new AppError(400, 'Video does not belong to the configured upload folder', 'BAD_ASSET');
  }
  let res;
  try {
    res = await cloudinary.api.resource(publicId, {
      resource_type: 'video', type: 'upload', media_metadata: true, timeout: requestTimeout,
    });
  } catch (error) {
    if ((error.http_code ?? error.error?.http_code) === 404) {
      throw new AppError(422, 'Uploaded video was not found in Cloudinary', 'ASSET_NOT_FOUND');
    }
    throw new AppError(502, 'Cloudinary could not verify the upload. Try again.', 'ASSET_LOOKUP_FAILED');
  }
  const format = String(res.format || '').toLowerCase();
  if (res.public_id !== publicId || res.resource_type !== 'video' || !res.secure_url?.startsWith('https://')) {
    throw new AppError(422, 'Cloudinary did not return a valid video asset', 'BAD_ASSET');
  }
  if (!(res.width > 0) || !(res.height > 0) ||
      !env.videoAllowedFormats.includes(format) || !Number.isInteger(res.bytes) ||
      res.bytes < 1 || res.bytes > env.videoMaxBytes) {
    await destroyVideo(publicId);
    throw new AppError(422, `Video rejected: allowed formats ${env.videoAllowedFormats.join(', ')}, max ${env.VIDEO_MAX_SIZE_MB}MB`, 'ASSET_REJECTED');
  }
  return {
    secureUrl: res.secure_url, duration: Math.round(res.duration ?? res.media_metadata?.duration ?? 0), bytes: res.bytes, format,
    thumbnailUrl: thumbnailFor(publicId),
  };
}

async function destroyVideo(publicId) {
  if (!env.cloudinaryConfigured || !publicId) return false;
  try {
    const { result } = await cloudinary.uploader.destroy(publicId, {
      resource_type: 'video', invalidate: true, timeout: requestTimeout,
    });
    if (result === 'ok' || result === 'not found') return true;
    console.error('[cloudinary] unexpected delete result', publicId, result);
  } catch (err) {
    console.error('[cloudinary] failed to delete asset', publicId, err.http_code ?? err.error?.http_code ?? err.code);
  }
  return false;
}

module.exports = { createUploadSignature, inspectUploadedVideo, destroyVideo, thumbnailFor };
