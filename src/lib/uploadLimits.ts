/**
 * The host refuses requests over 4.5 MB, and sending a file as text makes it a third
 * bigger, so the largest file that can really be sent is about 3.3 MB.
 */
export const MAX_UPLOAD_MB = 3;
export const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024;
