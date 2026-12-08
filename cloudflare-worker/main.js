import vortex from './vortex.js';
import stylista from './stylista.js';
const isStylista = request => {
  if (request.headers.get('X-Stylista-Token') !== null) return true;
  if (request.method === 'OPTIONS') return /x-stylista/i.test(request.headers.get('Access-Control-Request-Headers') || '');
  return false;
};
export default {
  async fetch(request, env, ctx) {
    if (isStylista(request)) return stylista.fetch(request, { ...env, ALLOWED_ORIGIN: env.STYLISTA_ORIGIN || '' }, ctx);
    return vortex.fetch(request, env, ctx);
  }
};
