// Cloudflare Pages Functions 진입점: /api/* 요청을 모두 server/routes.js로 넘겨요
import { handle } from '../../server/routes.js';
export const onRequest = ctx => handle(ctx.request, ctx.env);
