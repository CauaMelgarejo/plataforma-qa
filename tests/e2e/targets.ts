export const localHost = '127.0.0.1';
export const healthPath = '/api/v1/health';
export const apiOrigin = new URL(`http://${localHost}:43110`);
export const webOrigin = new URL(`http://${localHost}:43111`);
export const degradedWebOrigin = new URL(`http://${localHost}:43112`);
export const unavailableApiOrigin = new URL(`http://${localHost}:43113`);
