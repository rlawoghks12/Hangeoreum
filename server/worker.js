// Cloudflare Workers 진입점: /api/* 는 서버 코드가, 나머지는 화면 파일(dist)이 답해요
import { handle } from './routes.js';
export default {
  fetch(req, env) {
    return new URL(req.url).pathname.startsWith('/api/') ? handle(req, env) : env.ASSETS.fetch(req);
  },
};
