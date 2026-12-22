// 서버 저장소 (Netlify Blobs). 밖에서 직접 열 수 없고 서버 함수로만 읽고 써요.
import { getStore } from '@netlify/blobs';
const open = name => getStore({ name, consistency: 'strong' });
export const states = () => open('hg-states');    // 회원별 로드맵: 키 = 회원 id
export const shares = () => open('hg-shares');    // 공개한 로드맵: 키 = 무작위 id
export const owners = () => open('hg-owners');    // 회원이 공개한 로드맵 id 목록 (밖으로 내보내지 않음)
export const counts = () => open('hg-counts');    // 조회·가져오기 수
export const site = () => open('hg-site');        // 관리자가 넣은 교과목·일정 등

export const admins = () => open('hg-admins');    // 관리자 로그인 (2시간): 키 = 세션값의 해시

// 관리자 활동 기록 (최근 100개)
export async function audit(email, what) {
  const old = ((await site().get('audit', { type: 'json' })) || {}).list || [];
  await site().setJSON('audit', { list: [{ t: Date.now(), email, what }, ...old].slice(0, 100) });
}

export async function removeShare(id) { await Promise.all([shares().delete(id), counts().delete(id)]); }
export async function removeAll(userId) {
  const ids = ((await owners().get(userId, { type: 'json' })) || {}).ids || [];
  await Promise.all(ids.map(removeShare));
  await Promise.all([owners().delete(userId), states().delete(userId)]);
}
