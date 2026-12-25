/** Logical storage bucket that holds every project's authoring media. */
export const AUTHORING_MEDIA_BUCKET = 'authoring-media';

/** Largest decoded size of one authoring media object. */
export const AUTHORING_MEDIA_MAX_BYTES = 25 * 1024 * 1024;

/** Request body ceiling that admits the largest object in its Base64 JSON envelope. */
export const AUTHORING_MEDIA_BODY_LIMIT_BYTES =
  Math.ceil(AUTHORING_MEDIA_MAX_BYTES / 3) * 4 + 65536;
